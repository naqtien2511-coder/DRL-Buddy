"""GET /api/v1/dashboard, thống kê + hồ sơ + tiến độ dự đoán."""
from __future__ import annotations

from fastapi import APIRouter

from drl import config, database
from drl.regulation import DEDUCTION_SPECS
from drl import progress_predict as pp
from drl.profile_goals import goal_forecast

from ..deps import _clean

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def dashboard():
    stats = database.dashboard_stats()
    profile = database.latest_profile() or {}
    pred = pp.predict_progress()
    try:
        audit = database.recent_audit(8)
        audit_rows = audit.to_dict("records") if not audit.empty else []
    except Exception:  # noqa: BLE001
        audit_rows = []
    return _clean({
        "stats": stats,
        "sync_status": database.profile_sync_status(profile.get("student_id"), profile.get("semester")),
        "profile": profile,
        "goal_forecast":goal_forecast(profile),
        "score_type_labels": config.SCORE_TYPE_LABELS,
        "summary": pp.summarize(pred),
        "progress_rows": pred.get("rows", []),
        "totals": pred.get("totals", {}),
        "officer_bonus": pred.get("officer_bonus", {}),
        "deductions": pred.get("deductions", {}),
        "deduction_options": DEDUCTION_SPECS,
        "regulation_version": pred.get("regulation_version"),
        "completed": pred.get("completed", []),
        "overflow": pred.get("overflow", []),
        "audit": audit_rows,
    })
