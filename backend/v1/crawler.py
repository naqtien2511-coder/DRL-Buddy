"""Thu thập tự động: nguồn · kiểm tra sức khoẻ · chạy crawler."""
from __future__ import annotations

from fastapi import APIRouter

from drl import database

from ..deps import _clean

router = APIRouter(prefix="/crawler", tags=["crawler"])


@router.get("/sources")
def sources():
    from drl import crawler
    from drl.math_crawler import ensure_sources
    from drl.rss_crawler import ensure_sources as ensure_rss_sources
    from drl.library_crawler import ensure_sources as ensure_library_sources
    ensure_library_sources()
    ensure_sources()
    ensure_rss_sources()
    df = database.get_sources()
    from drl.rss_crawler import is_retired_source
    rows = [r for r in (df.to_dict("records") if df is not None and not df.empty else []) if not is_retired_source(r)]
    return {
        "sources": _clean(rows),
        "supported_sources": [{"key": k, "name": v.name,
                               "url": crawler.source_listing_url(v)}
                              for k, v in crawler.ALL_SOURCES.items()],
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


@router.post("/jobs")
def start_job():
    from .. import crawl_jobs
    return _clean(crawl_jobs.start())


@router.get("/jobs/{job_id}")
def job_status(job_id: str):
    from fastapi import HTTPException
    from .. import crawl_jobs
    job = crawl_jobs.snapshot(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Lượt thu thập không còn trong bộ nhớ, có thể máy chủ đã khởi động lại. Dữ liệu đã lưu vẫn được giữ.")
    return _clean(job)


@router.post("/bootstrap")
def bootstrap_empty_inventory():
    """Start/resume one bounded automatic scan only when the unfiltered warehouse is empty."""
    from .. import crawl_jobs
    return _clean(crawl_jobs.bootstrap_empty())
