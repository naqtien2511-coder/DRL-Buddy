"""Lộ trình tối ưu: POST /api/v1/roadmap/optimize · /roadmap/predict."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from drl import optimization_problem as op
from drl import score_estimate

from ..roadmap_explain import explain_activity
from ..deps import _clean
from ..schemas import OptimizeRequest, PredictRequest

router = APIRouter(prefix="/roadmap", tags=["roadmap"])


@router.post("/optimize")
def optimize(req: OptimizeRequest):
    """Giải bài toán LL-ĐRL -100% logic solve_optimization như bản cũ."""
    try:
        result = op.solve_optimization(
            student_id=req.student_id, semester=req.semester,
            params=req.params.model_dump(), include_past=req.include_past)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"{type(exc).__name__}: {exc}")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return {
        "problem": result["problem"]["name_vi"],
        "params": _clean(result["params"]),
        "cost_summary": _clean(result["cost_summary"]),
        "comparison": _clean(result["comparison"]),
        "route": _clean([
            {
                "id": a.get("id"), "title": a.get("title"),
                "start_time": a.get("start_time"), "end_time": a.get("end_time"),
                "criterion_code": a.get("criterion_code"),
                "expected_score": a.get("expected_score"),
                "cost_points": a.get("cost_points"),
                "net_value": a.get("net_value"),
                "difficulty": a.get("difficulty"),
                "time_cost": a.get("time_cost"),
                "location": a.get("location"),
                "campus": a.get("campus"),
                "explanation": explain_activity(a, result),
            } for a in result["route_activities"]
        ]),
        "net_selection": _clean({
            "n": result["net_selection"]["n"],
            "total_gross_score": result["net_selection"]["total_gross_score"],
            "total_net_value": result["net_selection"]["total_net_value"],
            "titles": [a.get("title") for a in result["net_selection"]["activities"]],
        }),
        "excluded_conflicts": _clean(result["excluded_conflicts"]),
        "excluded_missing": _clean(result.get("excluded_missing",[])),
        "prediction_model": _clean(result.get("prediction_model")),
    }


@router.post("/predict")
def predict(req: PredictRequest):
    """Dự đoán điểm của một hoạt động mới."""
    activity = {
        "title": req.title, "organizer": req.organizer,
        "duration_minutes": req.duration_minutes,
        "registration_deadline": req.registration_deadline,
        "location": req.location, "campus": req.campus,
    }
    return _clean(score_estimate.predict_new_activity(activity))
