"""Thu thập OSA thủ công: phân tích1 bài đăng qua AI/NLP nội bộ."""
from __future__ import annotations

from fastapi import APIRouter, Request

from drl import ai_engine, database

from ..deps import _clean, _save_report
from ..schemas import IngestRequest
from ..ai_settings import server_ai

router = APIRouter(tags=["ingest"])


@router.post("/ingest")
def ingest(req: IngestRequest, request: Request):
    cfg = server_ai()
    if cfg.ready and cfg.provider != "LOCAL":
        from .chat import claim_request
        claim_request(request.client.host if request.client else "unknown")
    text = req.text.strip()
    catalog = [dict(c) for c in database.get_criteria_dict().values()]
    report = ai_engine.analyze_post_with_ai(
        text, url=req.url, criteria_catalog=catalog,
        provider=cfg.provider if cfg.ready else "LOCAL", api_key=cfg.api_key if cfg.ready else "",
        model=cfg.model,
    )
    if report.get("meta", {}).get("ai_error"):
        report["meta"]["ai_error"] = "AI máy chủ chưa phản hồi hợp lệ; đã dùng bộ phân tích cục bộ."
    post_id, activity_id = _save_report(text, req.url, "MANUAL_PASTE", report)
    return {"ok": True, "post_id": post_id, "activity_id": activity_id,
            "report": _clean(report)}
