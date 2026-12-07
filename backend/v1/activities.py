"""Kho hoạt động: GET list · POST cập nhật/gộp/dọn."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from drl import config, database, score_estimate
from drl import progress_predict as pp
from drl.verification import is_verified
from drl.article_media import safe_image_url

from ..registration_links import registration_links
from ..activity_overview import activity_overview
from ..activity_display import title_presentation
from ..deps import _clean
from ..schemas import ActivityUpdateIn, OkResponse

router = APIRouter(tags=["activities"])


def _flag(value):
    if isinstance(value, str):
        return int(value.strip().lower() in ('1', 'true', 'yes'))
    return int(bool(value))


@router.get("/activities")
def list_activities(label: str = "", q: str = "", limit: int = Query(default=400, ge=1, le=400)):
    # Direct internal callers do not receive FastAPI Query dependency defaults.
    limit = limit if isinstance(limit, int) else 400
    df = database.get_activities()
    if df is None or df.empty:
        return {"items": [], "total": 0}
    try:
        done_ids = pp.completed_ids()
    except Exception:  # noqa: BLE001
        done_ids = set()
    label_l = (label or "").strip().upper()
    q_l = (q or "").strip().lower()
    rows = []
    for _, r in df.iterrows():
        # Normalize pandas nulls BEFORE scoring/flag coercion, not after.
        d = _clean(r.to_dict())
        verified = is_verified(d)
        if label_l == "VERIFIED_DRL":
            if not verified:
                continue
        elif label_l and str(d.get("relevance_label") or "").upper() != label_l:
            continue
        if q_l and q_l not in str(d.get("title") or "").lower():
            continue
        if len(rows) >= limit:
            break
        est = score_estimate.estimate_for_activity(d)
        aid = int(d.get("id") or 0)
        links = registration_links(d.get("raw_text") or d.get("description") or "")
        overview = activity_overview(d)
        preview = overview["intro"] or next(iter(overview["highlights"]), "")
        rows.append({
            "id": aid,
            **title_presentation(d.get("title")),
            "organizer": d.get("organizer"),
            "image_url": safe_image_url(d.get("image_url"),d.get("post_url") or "") or safe_image_url(d.get("post_image_url"),d.get("post_url") or ""),
            "image_page_url": safe_image_url(d.get("image_page_url")),
            "image_method": d.get("image_method"),
            "source_name": d.get("source_name"),
            "source_url": d.get("source_url"),
            "published_at": d.get("published_at"),
            "preview": preview[:200] + ("…" if len(preview) > 200 else ""),
            "location": d.get("location"),
            "campus": d.get("campus"),
            "start_time": d.get("start_time"),
            "end_time": d.get("end_time"),
            "registration_deadline": d.get("registration_deadline"),
            "score_range": score_estimate.format_range(est["min"], est["max"]) if est["known"] else "Chưa đủ căn cứ",
            "scoring": est,
            "criterion_code": est.get("criterion_code") or "",
            "label": d.get("relevance_label"),
            "status": d.get("verification_status"),
            "is_verified": verified,
            "missing_time": _flag(d.get("is_missing_time")),
            "missing_location": _flag(d.get("is_missing_location")),
            "missing_content": _flag(d.get("is_missing_content")),
            "url": d.get("post_url"),
            "registration_url": links[0] if links else None,
            "registration_links": links,
            "done": aid in done_ids,
        })
    rows = rows[: int(limit)]
    return {"items": _clean(rows), "total": len(rows)}


@router.post("/activities/merge")
def merge_duplicates() -> OkResponse:
    return {"ok": True, "result": _clean(database.merge_duplicates())}


@router.post("/activities/purge")
def purge_expired() -> OkResponse:
    return {"ok": True, "result": _clean(database.purge_expired_real_activities())}


@router.get("/activities/{activity_id}")
def activity_detail(activity_id: int):
    activity = database.get_activity(activity_id)
    if not activity:
        raise HTTPException(status_code=404, detail="Không tìm thấy hoạt động")
    return {"id": activity_id, "overview": activity_overview(activity)}


@router.post("/activities/{activity_id}")
def update_activity(activity_id: int, req: ActivityUpdateIn) -> OkResponse:
    if database.get_activity(activity_id) is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy hoạt động")
    if req.done is not None:
        if req.done:
            database.mark_activity_done(activity_id)
        else:
            database.unmark_activity_done(activity_id)
    if req.updates:
        database.update_activity(activity_id, req.updates)
    if req.status or req.label or req.note:
        cur = database.get_activity(activity_id) or {}
        database.set_verification_status(
            activity_id,
            status=req.status or str(cur.get("verification_status") or config.VERIFY_NONE),
            label=req.label,
            note=req.note,
        )
    return {"ok": True}


@router.post("/activities/{activity_id}/image")
def recover_image(activity_id: int):
    if not database.get_activity(activity_id):
        raise HTTPException(404, 'Không tìm thấy hoạt động.')
    from backend.feed_media import recover_activity_image
    image = recover_activity_image(activity_id)
    return {'ok': True, 'found': bool(image), **(image or {}),
            'message': 'Đã bổ sung ảnh từ nguồn phù hợp.' if image else 'Chưa tìm thấy ảnh đủ khớp với bài gốc. Giữ ảnh chờ để tránh gắn nhầm sự kiện.'}
