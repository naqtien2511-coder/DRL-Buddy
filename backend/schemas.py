"""Pydantic v2 schemas, validate chặt chẽ dữ liệu đầu vào & Response chuẩn."""
from __future__ import annotations

from typing import Any, Optional, Literal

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


class DeductionEntryIn(BaseModel):
    model_config = ConfigDict(extra='forbid')
    code: Literal['6.1','6.2','6.3','6.4','6.5','6.6','6.7']
    count: int = Field(default=1, ge=1, le=1000, strict=True)
    variant: Literal['absent','report'] = 'absent'

    @model_validator(mode='after')
    def semester_limits(self):
        if self.code in ('6.2','6.5','6.6') and self.count != 1:
            raise ValueError('Mục này chỉ tính một lần trong học kỳ quyết định.')
        if self.code != '6.4' and self.variant != 'absent':
            raise ValueError('Biến thể bài thu hoạch chỉ dùng cho mục 6.4.')
        return self


class StudentProfileIn(BaseModel):
    student_id: str = Field(min_length=1, max_length=32)
    semester: str = Field(min_length=1, max_length=32)
    full_name: str = Field(default="", max_length=120)
    faculty: str = Field(default="", max_length=160)
    current_total_score: Optional[float] = Field(default=None, ge=0, le=100)
    target_score: Optional[float] = Field(default=None, ge=0, le=100)
    score_type: str = ""
    officer_role: Optional[Literal['none','class_committee','union_association','other']] = None
    officer_assessment: Optional[Literal['not_assessed','completed_well','completed_excellent','not_completed']] = None
    officer_score_status: Optional[Literal['unknown','included','not_included']] = None
    deduction_entries: Optional[list[DeductionEntryIn]] = Field(default=None, max_length=7)
    deduction_score_status: Optional[Literal['unknown','included','not_included']] = None

    @field_validator('deduction_entries')
    @classmethod
    def unique_deductions(cls, value):
        if value is not None and len({e.code for e in value}) != len(value):
            raise ValueError('Mỗi mục điểm trừ chỉ khai một dòng.')
        return value

    @field_validator("student_id", "semester")
    @classmethod
    def _strip(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("không được để trống")
        return v


class ProfileEnvelope(BaseModel):
    goal_forecast: dict[str, Any] = Field(default_factory=dict)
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


# ---------------------------------------------------------------------------
# Tối ưu lộ trình (giữ nguyên giá trị mặc định từ config)
# ---------------------------------------------------------------------------


from drl import config as _config  # noqa: E402  (giá trị mặc định y như bản cũ)


class CostParams(BaseModel):
    model_config = ConfigDict(extra="allow")

    lambda_time: float = Field(default=_config.COST_PARAMS_DEFAULT["lambda_time"], ge=0, allow_inf_nan=False)
    lambda_distance: float = Field(default=_config.COST_PARAMS_DEFAULT["lambda_distance"], ge=0, allow_inf_nan=False)
    lambda_difficulty: float = Field(default=_config.COST_PARAMS_DEFAULT["lambda_difficulty"], ge=0, allow_inf_nan=False)
    buffer_minutes: int = Field(default=_config.COST_PARAMS_DEFAULT["buffer_minutes"], ge=0)
    time_budget_minutes: float = Field(default=_config.COST_PARAMS_DEFAULT["time_budget_minutes"], ge=0, allow_inf_nan=False)
    effort_budget: float = Field(default=_config.COST_PARAMS_DEFAULT["effort_budget"], ge=0, allow_inf_nan=False)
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


class ProfileTargetIn(BaseModel):
    student_id: str = Field(min_length=1, max_length=32)
    semester: str = Field(min_length=1, max_length=32)
    target_score: float = Field(gt=0, le=100, allow_inf_nan=False)
