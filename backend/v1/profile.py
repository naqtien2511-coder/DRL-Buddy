"""Hồ sơ sinh viên: GET/PUT /api/v1/profile và PATCH /api/v1/profile/target (sinh viên tự điền)."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from drl import config, database
from drl.profile_goals import goal_forecast

from ..schemas import ProfileEnvelope, StudentProfileIn, ProfileTargetIn

router = APIRouter(tags=["profile"])


@router.get("/profile", response_model=ProfileEnvelope)
def get_profile() -> ProfileEnvelope:
    return ProfileEnvelope(
        profile=database.latest_profile() or {},
        goal_forecast=goal_forecast(database.latest_profile() or {}),
        score_type_labels=config.SCORE_TYPE_LABELS,
    )


@router.put("/profile", response_model=ProfileEnvelope)
def put_profile(body: StudentProfileIn) -> ProfileEnvelope:
    """Sinh viên tự điền/sửa hồ sơ: MSSV, họ tên, khoa, học kỳ, điểm, ĐRL mong muốn…"""
    old = database.get_profile(body.student_id, body.semester) or {}
    score_type = body.score_type.strip()
    if score_type not in config.SCORE_TYPE_LABELS:
        score_type = str(old.get("score_type") or config.SCORE_TYPE_SELF_DECLARED)

    database.upsert_profile({
        "student_id": body.student_id,
        "semester": body.semester,
        "full_name": body.full_name.strip(),
        "faculty": body.faculty.strip(),
        "current_total_score": body.current_total_score,
        "score_type": score_type,
        "target_score": body.target_score or 0.0,
        "has_detailed_criteria": bool(old.get("has_detailed_criteria")),
        **({'deduction_entries':[e.model_dump() for e in body.deduction_entries]} if body.deduction_entries is not None else {}),
        **{k:getattr(body,k) for k in ('officer_role','officer_assessment','officer_score_status','deduction_score_status') if getattr(body,k) is not None},
    })
    return ProfileEnvelope(
        profile=database.latest_profile() or {},
        goal_forecast=goal_forecast(database.latest_profile() or {}),
        score_type_labels=config.SCORE_TYPE_LABELS,
    )


@router.patch("/profile/target", response_model=ProfileEnvelope)
def patch_profile_target(body: ProfileTargetIn) -> ProfileEnvelope:
    profile = database.update_profile_target(body.student_id, body.semester, body.target_score)
    if not profile:
        raise HTTPException(status_code=409, detail="Cần có hồ sơ sinh viên và học kỳ trước khi lưu mục tiêu.")
    return ProfileEnvelope(profile=profile, goal_forecast=goal_forecast(profile), score_type_labels=config.SCORE_TYPE_LABELS)
