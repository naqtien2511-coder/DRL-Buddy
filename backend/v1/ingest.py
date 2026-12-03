"""Thu thập OSA thủ công: phân tích1 bài đăng qua AI/NLP nội bộ."""
from __future__ import annotations

from fastapi import APIRouter

from drl import ai_engine, database

from ..deps import _clean, _save_report
from ..schemas import IngestRequest

router = APIRouter(tags=["ingest"])


@router.post("/ingest")
def ingest(req: IngestRequest):
    text = req.text.strip()
    catalog = [dict(c) for c in database.get_criteria_dict().values()]
    report = ai_engine.analyze_post_with_ai(
        text, url=req.url, criteria_catalog=catalog,
        provider=req.provider or "LOCAL", api_key=req.api_key or "",
        model=req.model or "",
    )
    post_id, activity_id = _save_report(text, req.url, "MANUAL_PASTE", report)
    return {"ok": True, "post_id": post_id, "activity_id": activity_id,
            "report": _clean(report)}
