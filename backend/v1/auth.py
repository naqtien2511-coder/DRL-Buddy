"""Tài khoản: đăng ký/đăng nhập cookie HttpOnly · profile · Google."""
from __future__ import annotations

import os
from typing import Optional

import requests as _requests
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field

from drl import auth as auth_mod

from ..deps import _require_user, _session_user, _set_session_cookie
from ..schemas import (
    AccountProfileIn,
    AuthConfigOut,
    DeleteAccountIn,
    GoogleConfigIn,
    GoogleSignInIn,
    LoginIn,
    OkResponse,
    PasswordChangeIn,
    RegisterIn,
    SetPasswordIn,
    UserEnvelope,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserEnvelope)
def register(response: Response, body: RegisterIn) -> UserEnvelope:
    try:
        user = auth_mod.create_user(
            body.username, body.password,
            display_name=body.display_name, email=body.email,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    _set_session_cookie(response, auth_mod.create_session(user["id"]))
    return UserEnvelope(user=user)


@router.post("/login", response_model=UserEnvelope)
def login(response: Response, body: LoginIn) -> UserEnvelope:
    try:
        user = auth_mod.authenticate(body.username, body.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    _set_session_cookie(response, auth_mod.create_session(user["id"]))
    return UserEnvelope(user=user)


@router.post("/logout", response_model=OkResponse)
def logout(request: Request, response: Response) -> OkResponse:
    auth_mod.revoke_token(request.cookies.get("drl_session"))
    response.delete_cookie("drl_session", path="/")
    return OkResponse()


@router.get("/me", response_model=UserEnvelope)
def me(request: Request) -> UserEnvelope:
    return UserEnvelope(user=_session_user(request))


def _google_client_id() -> str:
    # A deployment setting survives ephemeral SQLite rebuilds on free hosting.
    return os.environ.get("GOOGLE_CLIENT_ID", "").strip() or auth_mod.get_setting("google_client_id")


@router.get("/config", response_model=AuthConfigOut)
def config_out() -> AuthConfigOut:
    cid = _google_client_id()
    return AuthConfigOut(google_client_id=cid, google_ready=bool(cid))


@router.post("/google-config", response_model=AuthConfigOut)
def google_config(body: GoogleConfigIn) -> AuthConfigOut:
    """Lưu Google Client ID (app_settings, hiệu lực ngay, không cần restart)."""
    cid = body.client_id.strip()
    deployed = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
    if deployed:
        if cid != deployed:
            raise HTTPException(status_code=409, detail="Client ID được quản lý bằng GOOGLE_CLIENT_ID trên Render. Hãy sửa trong Environment của dịch vụ.")
        return AuthConfigOut(google_client_id=deployed, google_ready=True)
    auth_mod.set_setting("google_client_id", cid)
    return AuthConfigOut(google_client_id=cid, google_ready=bool(cid))


@router.post("/google", response_model=UserEnvelope)
def google_sign_in(body: GoogleSignInIn, response: Response,
                   request: Request) -> UserEnvelope:
    """Google ID token → đã đăng nhập: GẮN profile; chưa: đăng nhập/đăng ký."""
    client_id = _google_client_id()
    if not client_id:
        raise HTTPException(status_code=400,
                            detail="Chưa cấu hình Google Client ID trong Cài đặt.")
    try:
        resp = _requests.get("https://oauth2.googleapis.com/tokeninfo",
                             params={"id_token": body.credential}, timeout=10)
        info = resp.json()
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502,
                            detail=f"Không xác minh được Google: {exc}")
    if resp.status_code != 200 or "sub" not in info:
        raise HTTPException(status_code=400,
                            detail=info.get("error_description")
                            or "Token Google không hợp lệ.")
    if str(info.get("aud", "")) != str(client_id):
        raise HTTPException(status_code=400, detail="Client ID không khớp cấu hình.")

    if info.get("email_verified") not in (True, "true"):
        raise HTTPException(status_code=400, detail="Email Google chưa được xác minh.")
    sub = str(info["sub"])
    email = str(info.get("email") or "")
    name = str(info.get("name") or email.split("@")[0] or "Người dùng Google")
    picture = str(info.get("picture") or "")

    current = _session_user(request)
    if current:
        try:
            auth_mod.link_google(current["id"], sub, email, name, picture)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        return UserEnvelope(user=auth_mod.user_by_id(current["id"]), linked=True)

    user = auth_mod.login_or_register_google(sub, email, name, picture)
    _set_session_cookie(response, auth_mod.create_session(user["id"]))
    return UserEnvelope(user=user, linked=False)


@router.put("/profile", response_model=UserEnvelope)
def update_account_profile(request: Request, body: AccountProfileIn) -> UserEnvelope:
    user = _require_user(request)
    try:
        return UserEnvelope(user=auth_mod.update_profile(
            user["id"],
            display_name=body.display_name,
            email=body.email,
            avatar_color=body.avatar_color,
        ))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


class CharacterIn(BaseModel):
    model_config = ConfigDict(extra='forbid')
    character: dict = Field(max_length=14)


@router.put('/character', response_model=UserEnvelope)
def update_character(request: Request, body: CharacterIn) -> UserEnvelope:
    # Ownership comes ONLY from the authenticated cookie, never a client ID.
    user = _require_user(request)
    try:
        return UserEnvelope(user=auth_mod.update_character(user['id'], body.character))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/password", response_model=OkResponse)
def change_password(request: Request, body: PasswordChangeIn) -> OkResponse:
    user = _require_user(request)
    try:
        auth_mod.change_password(user["id"], body.old_password, body.new_password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return OkResponse()


@router.post("/set-password", response_model=OkResponse)
def set_password(request: Request, body: SetPasswordIn) -> OkResponse:
    """Đặt mật khẩu lần đầu cho tài khoản Google-only."""
    user = _require_user(request)
    try:
        auth_mod.set_password(user["id"], body.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return OkResponse()


@router.post("/unlink-google", response_model=UserEnvelope)
def unlink_google(request: Request) -> UserEnvelope:
    user = _require_user(request)
    try:
        auth_mod.unlink_google(user["id"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return UserEnvelope(user=auth_mod.user_by_id(user["id"]))


@router.post("/delete", response_model=OkResponse)
def delete_account(request: Request, response: Response,
                   body: DeleteAccountIn) -> OkResponse:
    user = _require_user(request)
    try:
        auth_mod.delete_account(user["id"], password=body.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    auth_mod.revoke_token(request.cookies.get("drl_session"))
    response.delete_cookie("drl_session", path="/")
    return OkResponse()
