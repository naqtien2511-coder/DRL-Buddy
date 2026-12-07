"""Helper dùng chung cho các router v1, giữ nguyên logic từ api.py."""
from __future__ import annotations

from datetime import date, datetime
from typing import Any, Optional

from fastapi import HTTPException, Request, Response

from drl import auth as auth_mod
from drl import config, database, score_estimate

SESSION_COOKIE = "drl_session"


def _clean(o: Any) -> Any:
    """Ép object (DataFrame/numpy/datetime…) sang JSON-safe."""
    import numpy as np
    import pandas as pd

    if o is pd.NA or o is pd.NaT:
        return None
    if isinstance(o, pd.DataFrame):
        return _clean(o.to_dict("records"))
    if isinstance(o, pd.Series):
        return _clean(o.tolist())
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items() if k != "owner_key"}
    if isinstance(o, (list, tuple, set)):
        return [_clean(v) for v in o]
    if isinstance(o, np.ndarray):
        return _clean(o.tolist())
    if isinstance(o, np.generic):
        return _clean(o.item())
    if isinstance(o, float):
        import math
        return o if math.isfinite(o) else None
    if isinstance(o, (datetime, date)):
        return o.isoformat()
    if o is None or isinstance(o, (str, int, bool)):
        return o
    return str(o)


def _current_student() -> tuple[str, str]:
    """MSSV + học kỳ đang dùng (ưu tiên hồ sơ trong DB)."""
    try:
        saved = database.latest_profile() or {}
    except Exception:  # noqa: BLE001
        saved = {}
    sid = str(saved.get("student_id") or "").strip() or "UNKNOWN"
    sem = str(saved.get("semester") or "").strip() or "-"
    return sid, sem


def _save_report(raw_text: str, url: str, fetch_method: str, report: dict) -> tuple[int, int]:
    """Ghi SourcePost + Activity từ báo cáo Schema 1 (bản copy của Tab 2)."""
    source_id = database.ensure_default_source()
    meta = report.get("extraction_meta") or {}
    post_id = database.insert_source_post(
        source_id=source_id,
        raw_text=raw_text,
        url=url or config.OSA_FACEBOOK_URL,
        fetch_method=fetch_method,
        external_post_id=None,
        published_at=None,
        relevance_label=report["relevance_label"],
        rejection_reason=meta.get("rejection_reason"),
    )
    act = report["activity"]
    flags = report["missing_flags"]
    activity_id = database.insert_activity({
        "source_post_id": post_id,
        "parent_activity_id": None,
        "title": act.get("title") or "Bài đăng chưa có tiêu đề",
        "description": raw_text[:1200],
        "organizer": act.get("organizer"),
        "location": act.get("location"),
        "campus": act.get("campus"),
        "start_time": act.get("start_time"),
        "end_time": act.get("end_time"),
        "registration_deadline": act.get("registration_deadline"),
        **score_estimate.estimate_fields({**act,"description":raw_text}),
        "criterion_code": act.get("criterion_code"),
        "relevance_label": report["relevance_label"],
        "verification_status": report["drl_assessment"].get("status", config.VERIFY_NONE),
        "is_missing_time": int(bool(flags.get("is_missing_time"))),
        "is_missing_location": int(bool(flags.get("is_missing_location"))),
        "is_missing_content": int(bool(flags.get("is_missing_content"))),
        "is_missing_score": int(not score_estimate.estimate_for_activity({**act,"description":raw_text})["known"]),
        "ai_explanation": (
            f"{report['drl_assessment'].get('reason', '')}\n\n"
            f"**Vì sao nhãn này?**{report['relevance_reason']}"
        ),
        "ai_source": (report.get("meta") or {}).get("ai_source"),
    })
    database.save_ai_analysis(post_id, (report.get("meta") or {}).get("ai_source", "LOCAL"), report)
    database.update_post_label(post_id, report["relevance_label"], meta.get("rejection_reason"))
    database.touch_source(source_id)
    return post_id, activity_id


# ---- phiên đăng nhập (cookie HttpOnly) ----


def _session_user(request: Request) -> Optional[dict]:
    return auth_mod.user_by_token(request.cookies.get(SESSION_COOKIE))


def _require_user(request: Request) -> dict:
    user = _session_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Cần đăng nhập.")
    return user


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE, token, max_age=auth_mod.SESSION_DAYS * 86400,
        httponly=True, samesite="lax", path="/",
    )
