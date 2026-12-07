"""Lộ trình tối ưu: POST /api/v1/roadmap/optimize · /roadmap/predict."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from drl import optimization_problem as op
from drl import score_estimate

from ..roadmap_explain import explain_activity
from ..activity_display import title_presentation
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
    def activity_json(a,basis='gross'):
        candidate=next((c for c in result.get('candidates_enriched',[]) if c.get('id')==a.get('id')),a)
        scoring=score_estimate.estimate_for_activity(candidate)
        explanation=explain_activity(a,result)
        if explanation and basis=='net':
            explanation={**explanation,'basis':'net','reason':'Được chọn theo giá trị sau chi phí, trong ngân sách thời gian/công sức và trần điểm. Đây là lựa chọn tham lam, không bảo đảm tối ưu toàn cục.'}
        return {**{key:a.get(key,candidate.get(key)) for key in ('id','title','start_time','end_time','criterion_code','cost_points','net_value','difficulty','time_cost','location','campus')},
                **title_presentation(a.get('title',candidate.get('title'))),
                'expected_score':candidate.get('_score',candidate.get('gross_score',a.get('expected_score'))),
                'score_min':candidate.get('_score_min',a.get('expected_score_min')),
                'score_max':candidate.get('_score_max',a.get('expected_score_max')),
                'scoring':scoring,'explanation':explanation}
    net=result['net_selection']
    return _clean({
        "problem": result["problem"]["name_vi"],
        "params": result["params"],
        "cost_summary": result["cost_summary"],
        "comparison": result["comparison"],
        "route": [activity_json(a) for a in result['route_activities']],
        "net_selection": {
            "n":net['n'],"total_gross_score":net['total_gross_score'],"total_net_value":net['total_net_value'],
            "titles":[a.get('title') for a in net['activities']],
            "activities":[activity_json(a,'net') for a in sorted(net['activities'],key=lambda a:str(a.get('start_time') or ''))],
            "rejected_due_to_cost":net.get('rejected_due_to_cost',[]),
        },
        "excluded_conflicts":result['excluded_conflicts'],
        "excluded_missing":result.get('excluded_missing',[]),
        "prediction_model":result.get('prediction_model'),
    })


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
