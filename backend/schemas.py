"""Pydantic v2 schemas, validate chặt chẽ dữ liệu đầu vào & Response chuẩn."""
from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

# ---------------------------------------------------------------------------
# Chung
# ---------------------------------------------------------------------------


class OkResponse(BaseModel):
    ok: bool = True


class HealthResponse(BaseModel):
    status: str = "ok"


# ---------------------------------------------------------------------------
# Đồng bộ Chrome Extension (hcmus_sync.json), validate CHẶT
# ---------------------------------------------------------------------------


class SyncStudentProfile(BaseModel):
    """Hồ sơ trong gói sync, thêm khoá lạ vẫn chấp nhận (extension hay gửi dư)."""

    model_config = ConfigDict(extra="allow")

    student_id: str = Field(min_length=1, description="MSSV không được rỗng")
    semester: str = Field(min_length=1, description="Học kỳ không được rỗng")


class SyncProgressRow(BaseModel):
    model_config = ConfigDict(extra="allow")

    criterion_code: str = Field(min_length=1, description="Thiếu mã tiêu chí")


class SyncTimetableRow(BaseModel):
    model_config = ConfigDict(extra="allow")

    course_code: Any = None
    day_of_week: Any = None
    start_time: Any = None
    end_time: Any = None

    @model_validator(mode="after")
    def _require_fields(self) -> "SyncTimetableRow":
        for name in ("course_code", "day_of_week", "start_time", "end_time"):
            v = getattr(self, name)
            if v is None or (isinstance(v, str) and not v.strip()):
                raise ValueError(f"thiếu '{name}'")
        return self


class SyncPayload(BaseModel):
    """Gói JSON Schema2, đúng4 khoá bắt buộc + cấu trúc lõi."""

    model_config = ConfigDict(extra="allow")

    sync_source: str = Field(min_length=1)
    student_profile: SyncStudentProfile
    drl_progress: list[SyncProgressRow] = Field(default_factory=list)
    timetable: list[SyncTimetableRow] = Field(default_factory=list)


class SyncRequest(BaseModel):
    payload: SyncPayload


class SyncResponse(BaseModel):
    ok: bool
    errors: Optional[list[str]] = None
    result: Optional[dict[str, Any]] = None


# ---------------------------------------------------------------------------
# Hồ sơ sinh viên (sinh viên tự điền)
# ---------------------------------------------------------------------------


class StudentProfileIn(BaseModel):
    student_id: str = Field(min_length=1, max_length=32)
    semester: str = Field(min_length=1, max_length=32)
    full_name: str = Field(default="", max_length=120)
    faculty: str = Field(default="", max_length=160)
    current_total_score: Optional[float] = Field(default=None, ge=0, le=100)
    target_score: Optional[float] = Field(default=None, ge=0, le=100)
    score_type: str = ""

    @field_validator("student_id", "semester")
    @classmethod
    def _strip(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("không được để trống")
        return v


class ProfileEnvelope(BaseModel):
    profile: dict[str, Any]
    score_type_labels: dict[str, str]


# ---------------------------------------------------------------------------
# Hoạt động / thời khóa biểu
# ---------------------------------------------------------------------------


class ActivityUpdateIn(BaseModel):
    model_config = ConfigDict(extra="allow")

    label: Optional[str] = None
    status: Optional[str] = None
    note: Optional[str] = None
    done: Optional[bool] = None
    updates: Optional[dict[str, Any]] = None


class ScheduleEntryIn(BaseModel):
    model_config = ConfigDict(extra="allow")

    course_name: str = Field(min_length=1)
    day_of_week: str = Field(min_length=1)
    start_time: str = Field(min_length=1)
    end_time: str = Field(min_length=1)
    course_code: str = "PERSONAL"
    event_type: str = "personal"
    room: str = ""
    campus: str = ""
    notes: str = ""


class SchedulePatchIn(BaseModel):
    updates: dict[str, Any]


# ---------------------------------------------------------------------------
# Phân tích OSA / ML
# ---------------------------------------------------------------------------


class IngestRequest(BaseModel):
    text: str = Field(min_length=20, description="Bài đăng cần ≥20 ký tự")
    url: str = ""
    provider: str = "LOCAL"
    api_key: str = ""
    model: str = ""


# ---------------------------------------------------------------------------
# Tối ưu lộ trình (giữ nguyên giá trị mặc định từ config)
# ---------------------------------------------------------------------------


from drl import config as _config  # noqa: E402  (giá trị mặc định y như bản cũ)


class CostParams(BaseModel):
    model_config = ConfigDict(extra="allow")

    lambda_time: float = _config.COST_PARAMS_DEFAULT["lambda_time"]
    lambda_distance: float = _config.COST_PARAMS_DEFAULT["lambda_distance"]
    lambda_difficulty: float = _config.COST_PARAMS_DEFAULT["lambda_difficulty"]
    buffer_minutes: int = _config.COST_PARAMS_DEFAULT["buffer_minutes"]
    time_budget_minutes: float = _config.COST_PARAMS_DEFAULT["time_budget_minutes"]
    effort_budget: float = _config.COST_PARAMS_DEFAULT["effort_budget"]
    home_campus: str = _config.COST_PARAMS_DEFAULT["home_campus"]


class OptimizeRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    student_id: Optional[str] = None
    semester: Optional[str] = None
    include_past: bool = False
    params: CostParams = Field(default_factory=CostParams)


class PredictRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    title: str = Field(min_length=1)
    organizer: str = ""
    duration_minutes: Optional[float] = None
    registration_deadline: Optional[str] = None
    location: str = ""
    campus: str = ""


# ---------------------------------------------------------------------------
# Tài khoản
# ---------------------------------------------------------------------------


class RegisterIn(BaseModel):
    username: str = Field(pattern=r"^[a-z0-9_.]{3,24}$",
                          description="3-24 ký tự: a-z0-9_.")
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(default="", max_length=80)
    email: str = Field(default="", max_length=160)


class LoginIn(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class GoogleSignInIn(BaseModel):
    credential: str = Field(min_length=20, description="Google ID token")


class FirebaseSignInIn(BaseModel):
    """Firebase ID token (email/password) từ client."""

    model_config = ConfigDict(extra="ignore")

    credential: str = Field(min_length=30, description="Firebase id_token")


class FirebaseConfigIn(BaseModel):
    """Cấu hình Firebase Web (public by design, an toàn khi lộ)."""

    model_config = ConfigDict(extra="ignore")

    api_key: str = Field(min_length=10)
    auth_domain: str = Field(min_length=5)
    project_id: str = ""


class FirebaseConfigOut(BaseModel):
    configured: bool = False
    api_key: str = ""
    auth_domain: str = ""
    project_id: str = ""


class GoogleConfigIn(BaseModel):
    client_id: str = Field(default="", max_length=256)


class AccountProfileIn(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=80)
    email: Optional[str] = Field(default=None, max_length=160)
    avatar_color: Optional[str] = Field(default=None, max_length=16)


class PasswordChangeIn(BaseModel):
    old_password: str = ""
    new_password: str = Field(min_length=6, max_length=128)


class SetPasswordIn(BaseModel):
    password: str = Field(min_length=6, max_length=128)


class DeleteAccountIn(BaseModel):
    password: str = ""


class UserEnvelope(BaseModel):
    user: Optional[dict[str, Any]] = None
    linked: Optional[bool] = None


class AuthConfigOut(BaseModel):
    google_client_id: str = ""
    google_ready: bool = False
