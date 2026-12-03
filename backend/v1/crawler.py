"""Thu thập tự động: nguồn · kiểm tra sức khoẻ · chạy crawler."""
from __future__ import annotations

from fastapi import APIRouter

from drl import database

from ..deps import _clean

router = APIRouter(prefix="/crawler", tags=["crawler"])


@router.get("/sources")
def sources():
    from drl.math_crawler import ensure_sources
    ensure_sources()
    df = database.get_sources()
    rows = df.to_dict("records") if df is not None and not df.empty else []
    return {
        "sources": _clean(rows),
        "duplicates": _clean(database.count_duplicates()),
        "stats": _clean(database.dashboard_stats()),
    }


@router.post("/health")
def health():
    from drl import crawler
    return {"items": _clean(crawler.health_check())}


@router.post("/run")
def run():
    from drl import crawler
    records, status = crawler.crawl_to_records(max_pages=2, per_page=50)
    saved = crawler.save_crawled_posts(records) if records else {}
    return {"status": _clean(status), "saved": _clean(saved), "n_records": len(records)}
