"""Smart DRL Assistant — FastAPI backend + Web UI (HTML/CSS, màu xanh biển).

Chạy:
    uvicorn api:app --host 0.0.0.0 --port 8000

GET  /                    — trang web (static/index.html)
GET  /static/*            — CSS/JS
GET  /health              — kiểm tra sống
GET  /problem             — định nghĩa bài toán tối ưu
POST /optimize            — giải bài toán LL-ĐRL
POST /predict             — dự đoán điểm hoạt động mới
GET  /api/dashboard       — thống kê + hồ sơ + tiến độ dự đoán
POST /api/sync            — đồng bộ gói JSON Chrome Extension
GET  /api/activities      — danh sách hoạt động (lọc theo nhãn/từ khoá)
POST /api/activity/update — đổi nhãn / xác minh / đánh dấu đã tham gia
POST /api/activities/merge   — gộp hoạt động trùng
POST /api/activities/purge   — dọn hoạt động đã hết hạn
GET  /api/schedule        — thời khóa biểu + việc bận
POST /api/schedule        — thêm mục
POST /api/schedule/update — sửa mục
POST /api/schedule/delete  — xoá mục
GET  /api/criteria        — danh mục tiêu chí ĐRL
POST /api/criteria/framework — nạp khung quy chế
GET  /api/crawler/sources — nguồn thu thập + thống kê kho
POST /api/crawler/health  — kiểm tra nguồn còn sống
POST /api/crawler/run     — thu thập tự động (gọi web trường)
POST /api/ingest          — phân tích + lưu 1 bài OSA (paste tay)
POST /api/ml/run          — chạy benchmark Baseline vs ML
"""
from __future__ import annotations

import json
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Optional

from fastapi import FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from drl import auth as auth_mod
from drl import config, database, optimization_problem as op
from drl import score_estimate

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="Smart DRL Assistant API",
    description="Backend HTML/CSS/FastAPI cho bài toán tối ưu lộ trình rèn luyện.",
    version="3.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


@app.middleware("http")
async def _no_cache_browser(request, call_next):
    """HTML/JS/CSS phải luôn tải mới.

    Tránh lỗi "trang mới + JS cũ trong cache" (nút lịch hiện nhưng JS cũ
    không có code tải lịch → treo 'Đang tải lịch…').
    """
    resp = await call_next(request)
    path = request.url.path
    if path == "/" or path.startswith("/static/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


# ---------------------------------------------------------------------------
# Tiện ích
# ---------------------------------------------------------------------------
def _clean(o: Any) -> Any:
    """Ép object (DataFrame/numpy/datetime…) sang JSON-safe."""
    import numpy as np
    import pandas as pd

    if isinstance(o, pd.DataFrame):
        return o.to_dict("records")
    if isinstance(o, pd.Series):
        return o.tolist()
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple, set)):
        return [_clean(v) for v in o]
    if isinstance(o, np.integer):
        return int(o)
    if isinstance(o, np.floating):
        return float(o)
    if isinstance(o, np.ndarray):
        return o.tolist()
    if isinstance(o, (datetime, date)):
        return o.isoformat()
    if o is None or isinstance(o, (str, int, float, bool)):
        return o
    return str(o)


def _current_student() -> tuple[str, str]:
    """MSSV + học kỳ đang dùng (ưu tiên hồ sơ trong DB)."""
    try:
        saved = database.latest_profile() or {}
    except Exception:  # noqa: BLE001
        saved = {}
    sid = str(saved.get("student_id") or "").strip() or "UNKNOWN"
    sem = str(saved.get("semester") or "").strip() or "—"
    return sid, sem


def _save_report(raw_text: str, url: str, fetch_method: str, report: dict) -> tuple[int, int]:
    """Ghi SourcePost + Activity từ báo cáo Schema 1 (bản copy của Tab 2)."""
    source_id = database.ensure_default_source()
    meta = report.get("extraction_meta") or {}
    post_id = database.insert_source_post(
        source_id=source_id,
        raw_text=raw_text,
        url=url or config.OSA_FACEBOOK_URL,
        fetch_method=fetch_method,
        external_post_id=None,
        published_at=None,
        relevance_label=report["relevance_label"],
        rejection_reason=meta.get("rejection_reason"),
    )
    act = report["activity"]
    flags = report["missing_flags"]
    activity_id = database.insert_activity({
        "source_post_id": post_id,
        "parent_activity_id": None,
        "title": act.get("title") or "Bài đăng chưa có tiêu đề",
        "description": raw_text[:1200],
        "organizer": act.get("organizer"),
        "location": act.get("location"),
        "campus": act.get("campus"),
        "start_time": act.get("start_time"),
        "end_time": act.get("end_time"),
        "registration_deadline": act.get("registration_deadline"),
        **score_estimate.estimate_fields(act),
        "criterion_code": act.get("criterion_code"),
        "relevance_label": report["relevance_label"],
        "verification_status": report["drl_assessment"].get("status", config.VERIFY_NONE),
        "is_missing_time": int(bool(flags.get("is_missing_time"))),
        "is_missing_location": int(bool(flags.get("is_missing_location"))),
        "is_missing_content": int(bool(flags.get("is_missing_content"))),
        "is_missing_score": 0,
        "ai_explanation": (
            f"{report['drl_assessment'].get('reason', '')}\n\n"
            f"**Vì sao nhãn này?**{report['relevance_reason']}"
        ),
        "ai_source": (report.get("meta") or {}).get("ai_source"),
    })
    database.save_ai_analysis(post_id, (report.get("meta") or {}).get("ai_source", "LOCAL"), report)
    database.update_post_label(post_id, report["relevance_label"], meta.get("rejection_reason"))
    database.touch_source(source_id)
    return post_id, activity_id


# ---------------------------------------------------------------------------
# Web UI (HTML + CSS)
# ---------------------------------------------------------------------------
@app.get("/")
def index():
    return FileResponse(STATIC_DIR / "index.html")


app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


# ---------------------------------------------------------------------------
# API cũ (giữ nguyên cho Render / tích hợp)
# ---------------------------------------------------------------------------
class CostParams(BaseModel):
    lambda_time: float = config.COST_PARAMS_DEFAULT["lambda_time"]
    lambda_distance: float = config.COST_PARAMS_DEFAULT["lambda_distance"]
    lambda_difficulty: float = config.COST_PARAMS_DEFAULT["lambda_difficulty"]
    buffer_minutes: int = config.COST_PARAMS_DEFAULT["buffer_minutes"]
    time_budget_minutes: float = config.COST_PARAMS_DEFAULT["time_budget_minutes"]
    effort_budget: float = config.COST_PARAMS_DEFAULT["effort_budget"]
    home_campus: str = config.COST_PARAMS_DEFAULT["home_campus"]


class OptimizeRequest(BaseModel):
    student_id: Optional[str] = None
    semester: Optional[str] = None
    include_past: bool = False
    params: CostParams = Field(default_factory=CostParams)


class PredictRequest(BaseModel):
    title: str
    organizer: str = ""
    duration_minutes: Optional[float] = None
    registration_deadline: Optional[str] = None
    location: str = ""
    campus: str = ""


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/problem")
def problem():
    return op.PROBLEM_DEFINITION


@app.post("/optimize")
def optimize(req: OptimizeRequest):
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
            } for a in result["route_activities"]
        ]),
        "net_selection": _clean({
            "n": result["net_selection"]["n"],
            "total_gross_score": result["net_selection"]["total_gross_score"],
            "total_net_value": result["net_selection"]["total_net_value"],
            "titles": [a.get("title") for a in result["net_selection"]["activities"]],
        }),
        "excluded_conflicts": _clean(result["excluded_conflicts"]),
        "prediction_model": _clean(result.get("prediction_model")),
    }


@app.post("/predict")
def predict(req: PredictRequest):
    activity = {
        "title": req.title, "organizer": req.organizer,
        "duration_minutes": req.duration_minutes,
        "registration_deadline": req.registration_deadline,
        "location": req.location, "campus": req.campus,
    }
    return _clean(score_estimate.predict_new_activity(activity))


# ---------------------------------------------------------------------------
# 1. TỔNG QUAN & ĐỒNG BỘ
# ---------------------------------------------------------------------------
@app.get("/api/dashboard")
def api_dashboard():
    from drl import progress_predict as pp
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
        "profile": profile,
        "score_type_labels": config.SCORE_TYPE_LABELS,
        "summary": pp.summarize(pred),
        "progress_rows": pred.get("rows", []),
        "totals": pred.get("totals", {}),
        "completed": pred.get("completed", []),
        "overflow": pred.get("overflow", []),
        "audit": audit_rows,
    })


@app.get("/api/profile")
def api_profile_get():
    """Hồ sơ sinh viên hiện tại + nhãn nguồn điểm."""
    return {"profile": database.latest_profile() or {},
            "score_type_labels": config.SCORE_TYPE_LABELS}


@app.put("/api/profile")
def api_profile_put(body: dict):
    """Sinh viên tự điền/sửa hồ sơ: MSSV, họ tên, khoa, học kỳ, điểm, ĐRL mong muốn…"""
    old = database.latest_profile() or {}
    sid = str(body.get("student_id") or "").strip()
    sem = str(body.get("semester") or "").strip()
    if not sid:
        raise HTTPException(status_code=400, detail="MSSV không được để trống.")
    if not sem:
        raise HTTPException(status_code=400, detail="Học kỳ không được để trống.")

    def _num(val, label):
        if val is None or str(val).strip() == "":
            return None
        try:
            return float(val)
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail=f"{label} phải là số.")

    current = _num(body.get("current_total_score"), "Điểm hiện tại")
    target = _num(body.get("target_score"), "ĐRL mong muốn") or 0.0
    score_type = str(body.get("score_type") or "").strip()
    if score_type not in config.SCORE_TYPE_LABELS:
        score_type = str(old.get("score_type") or config.SCORE_TYPE_SELF_DECLARED)

    database.upsert_profile({
        "student_id": sid,
        "semester": sem,
        "full_name": str(body.get("full_name") or "").strip(),
        "faculty": str(body.get("faculty") or "").strip(),
        "current_total_score": current,
        "score_type": score_type,
        "target_score": target,
        "has_detailed_criteria": bool(old.get("has_detailed_criteria")),
    })
    return {"profile": database.latest_profile() or {},
            "score_type_labels": config.SCORE_TYPE_LABELS}


class SyncRequest(BaseModel):
    payload: dict


@app.post("/api/sync")
def api_sync(req: SyncRequest):
    from drl import ui_common as ui
    ok, errors = ui.validate_sync_payload(req.payload)
    if not ok:
        return {"ok": False, "errors": errors}
    result = ui.apply_sync_payload(req.payload)
    return {"ok": True, "result": _clean(result)}


# ---------------------------------------------------------------------------
# 4. KHO HOẠT ĐỘNG
# ---------------------------------------------------------------------------
@app.get("/api/activities")
def api_activities(label: str = "", q: str = "", limit: int = 400):
    df = database.get_activities()
    if df is None or df.empty:
        return {"items": [], "total": 0}
    try:
        from drl import progress_predict as pp
        done_ids = pp.completed_ids()
    except Exception:  # noqa: BLE001
        done_ids = set()
    label_l = (label or "").strip().upper()
    q_l = (q or "").strip().lower()
    rows = []
    for _, r in df.iterrows():
        d = r.to_dict()
        if label_l and str(d.get("relevance_label") or "").upper() != label_l:
            continue
        if q_l and q_l not in str(d.get("title") or "").lower():
            continue
        est = score_estimate.estimate_for_activity(d)
        aid = int(d.get("id") or 0)
        rows.append({
            "id": aid,
            "title": d.get("title"),
            "organizer": d.get("organizer"),
            "location": d.get("location"),
            "campus": d.get("campus"),
            "start_time": d.get("start_time"),
            "end_time": d.get("end_time"),
            "registration_deadline": d.get("registration_deadline"),
            "score_range": score_estimate.format_range(est["min"], est["max"]),
            "scoring": est,
            "criterion_code": d.get("criterion_code"),
            "label": d.get("relevance_label"),
            "status": d.get("verification_status"),
            "missing_time": int(d.get("is_missing_time") or 0),
            "missing_location": int(d.get("is_missing_location") or 0),
            "missing_content": int(d.get("is_missing_content") or 0),
            "url": d.get("post_url"),
            "done": aid in done_ids,
        })
    rows = rows[: int(limit)]
    return {"items": _clean(rows), "total": len(rows)}


class ActivityUpdate(BaseModel):
    id: int
    label: Optional[str] = None
    status: Optional[str] = None
    note: Optional[str] = None
    done: Optional[bool] = None
    updates: Optional[dict] = None


@app.post("/api/activity/update")
def api_activity_update(req: ActivityUpdate):
    if database.get_activity(req.id) is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy hoạt động")
    if req.done is not None:
        if req.done:
            database.mark_activity_done(req.id)
        else:
            database.unmark_activity_done(req.id)
    if req.updates:
        database.update_activity(req.id, req.updates)
    if req.status or req.label or req.note:
        cur = database.get_activity(req.id) or {}
        database.set_verification_status(
            req.id,
            status=req.status or str(cur.get("verification_status") or config.VERIFY_NONE),
            label=req.label,
            note=req.note,
        )
    return {"ok": True}


@app.post("/api/activities/merge")
def api_activities_merge():
    return {"ok": True, "result": _clean(database.merge_duplicates())}


@app.post("/api/activities/purge")
def api_activities_purge():
    return {"ok": True, "result": _clean(database.purge_expired_real_activities())}


# ---------------------------------------------------------------------------
# 5. THỜI KHÓA BIỂU
# ---------------------------------------------------------------------------
@app.get("/api/schedule")
def api_schedule():
    sid, _ = _current_student()
    df = database.get_schedule(sid)
    items = df.to_dict("records") if df is not None and not df.empty else []
    return {"student_id": sid, "items": _clean(items)}


class ScheduleEntry(BaseModel):
    course_name: str
    day_of_week: str
    start_time: str
    end_time: str
    course_code: str = "PERSONAL"
    event_type: str = "personal"
    room: str = ""
    campus: str = ""
    notes: str = ""


@app.post("/api/schedule")
def api_schedule_add(req: ScheduleEntry):
    sid, sem = _current_student()
    eid = database.add_schedule_entry(sid, sem, req.model_dump())
    return {"ok": True, "id": eid}


class ScheduleUpdate(BaseModel):
    id: int
    updates: dict


@app.post("/api/schedule/update")
def api_schedule_update(req: ScheduleUpdate):
    database.update_schedule_entry(req.id, req.updates)
    return {"ok": True}


class IdReq(BaseModel):
    id: int


@app.post("/api/schedule/delete")
def api_schedule_delete(req: IdReq):
    database.delete_schedule_entry(req.id)
    return {"ok": True}


# ---------------------------------------------------------------------------
# 6. LỘ TRÌNH TỐI ƯU — dùng /optimize ở trên
# ---------------------------------------------------------------------------


# ---------------------------------------------------------------------------
# 7. QUY CHẾ ĐRL
# ---------------------------------------------------------------------------
@app.get("/api/criteria")
def api_criteria():
    df = database.get_criteria()
    items = df.to_dict("records") if df is not None and not df.empty else []
    return {"items": _clean(items)}


@app.post("/api/criteria/framework")
def api_criteria_framework():
    n = database.ensure_rule_framework()
    return {"ok": True, "loaded": int(n or 0)}


# ---------------------------------------------------------------------------
# 2. THU THẬP TỰ ĐỘNG
# ---------------------------------------------------------------------------
@app.get("/api/crawler/sources")
def api_crawler_sources():
    df = database.get_sources()
    sources = df.to_dict("records") if df is not None and not df.empty else []
    return {
        "sources": _clean(sources),
        "duplicates": _clean(database.count_duplicates()),
        "stats": _clean(database.dashboard_stats()),
    }


@app.post("/api/crawler/health")
def api_crawler_health():
    from drl import crawler
    return {"items": _clean(crawler.health_check())}


@app.post("/api/crawler/run")
def api_crawler_run():
    from drl import crawler
    records, status = crawler.crawl_to_records(max_pages=2, per_page=50)
    saved = crawler.save_crawled_posts(records) if records else {}
    return {"status": _clean(status), "saved": _clean(saved), "n_records": len(records)}


# ---------------------------------------------------------------------------
# 3. THU THẬT OSA (THỦ CÔNG)
# ---------------------------------------------------------------------------
class IngestRequest(BaseModel):
    text: str
    url: str = ""
    provider: str = "LOCAL"
    api_key: str = ""
    model: str = ""


@app.post("/api/ingest")
def api_ingest(req: IngestRequest):
    text = (req.text or "").strip()
    if len(text) < 20:
        raise HTTPException(status_code=400, detail="Bài đăng quá ngắn (cần ≥ 20 ký tự)")
    from drl import ai_engine
    catalog = [dict(c) for c in database.get_criteria_dict().values()]
    report = ai_engine.analyze_post_with_ai(
        text, url=req.url, criteria_catalog=catalog,
        provider=req.provider or "LOCAL", api_key=req.api_key or "",
        model=req.model or "",
    )
    post_id, activity_id = _save_report(text, req.url, "MANUAL_PASTE", report)
    return {"ok": True, "post_id": post_id, "activity_id": activity_id,
            "report": _clean(report)}


# ---------------------------------------------------------------------------
# 8. ĐÁNH GIÁ ML
# ---------------------------------------------------------------------------
@app.post("/api/ml/run")
def api_ml_run():
    from drl import ml_benchmark as ml
    r = ml.run_benchmark()
    return _clean({
        "labels": r.labels,
        "n_train": r.n_train,
        "n_test": r.n_test,
        "metrics_ml": r.metrics_ml,
        "metrics_baseline": r.metrics_baseline,
        "report_ml": r.report_ml,
        "report_baseline": r.report_baseline,
        "confusion_ml": r.confusion_ml.tolist(),
        "confusion_baseline": r.confusion_baseline.tolist(),
        "cv_scores": r.cv_scores,
        "top_features": r.top_features,
    })


# ---------------------------------------------------------------------------
# LỊCH TUẦN (calendar) — dùng lại module calendar_view HTML sẵn có
# ---------------------------------------------------------------------------
@app.get("/api/schedule/week")
def api_schedule_week(offset: int = 0):
    from drl import calendar_view as cv
    sid, _ = _current_student()
    df = database.get_schedule(sid)
    events = cv.schedule_to_events(df)
    week_start = (date.today() - timedelta(days=date.today().weekday())
                  + timedelta(weeks=int(offset)))
    html = cv.build_week_grid(events, week_start=week_start)
    return {"week_start": week_start.isoformat(), "html": html,
            "n_events": len(events)}


@app.get("/api/schedule/month")
def api_schedule_month(year: Optional[int] = None, month: Optional[int] = None):
    from drl import calendar_view as cv
    today = date.today()
    y = int(year) if year else today.year
    m = int(month) if month else today.month
    if not (1 <= m <= 12):
        raise HTTPException(status_code=400, detail="month không hợp lệ (1-12)")
    if not (2000 <= y <= 2100):
        raise HTTPException(status_code=400, detail="year không hợp lệ")
    sid, _ = _current_student()
    df = database.get_schedule(sid)
    events = cv.schedule_to_events(df)
    return {"year": y, "month": m, "label": f"Tháng {m} năm {y}",
            "html": cv.build_month_grid(events, y, m),
            "n_events": len(events)}


# ---------------------------------------------------------------------------
# OCR — nhận diện chữ trong ảnh bài đăng (Tesseract 5 + vie+eng)
# ---------------------------------------------------------------------------
@app.post("/api/ocr")
async def api_ocr(file: UploadFile = File(...)):
    import io
    import time as _time

    import pytesseract
    from PIL import Image, ImageOps

    raw = await file.read()
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Ảnh quá lớn (tối đa 8MB)")
    try:
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)  # xoay đúng chiều ảnh điện thoại
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400,
                            detail=f"File không phải ảnh hợp lệ: {exc}")
    if img.mode == "RGBA":
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[-1])
        img = bg
    elif img.mode != "RGB":
        img = img.convert("RGB")
    t0 = _time.time()
    try:
        text = pytesseract.image_to_string(img, lang="vie+eng")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"OCR lỗi: {exc}")
    return {"text": (text or "").strip(),
            "ms": int((_time.time() - t0) * 1000),
            "size": [img.size[0], img.size[1]],
            "engine": "Tesseract 5 (vie+eng)"}


# ---------------------------------------------------------------------------
# TÀI KHOẢN — đăng ký/đăng nhập (cookie HttpOnly), profile, nối Google
# ---------------------------------------------------------------------------
SESSION_COOKIE = "drl_session"


def _session_user(request: Request) -> Optional[dict]:
    return auth_mod.user_by_token(request.cookies.get(SESSION_COOKIE))


def _require_user(request: Request) -> dict:
    user = _session_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Cần đăng nhập.")
    return user


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE, token, max_age=auth_mod.SESSION_DAYS * 86400,
        httponly=True, samesite="lax", path="/",
    )


@app.post("/api/auth/register")
def api_register(request: Request, response: Response, body: dict):
    try:
        user = auth_mod.create_user(
            body.get("username", ""), body.get("password", ""),
            display_name=body.get("display_name", ""), email=body.get("email", ""),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    _set_session_cookie(response, auth_mod.create_session(user["id"]))
    return {"user": user}


@app.post("/api/auth/login")
def api_login(response: Response, body: dict):
    try:
        user = auth_mod.authenticate(body.get("username", ""), body.get("password", ""))
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    _set_session_cookie(response, auth_mod.create_session(user["id"]))
    return {"user": user}


@app.post("/api/auth/logout")
def api_logout(request: Request, response: Response):
    auth_mod.revoke_token(request.cookies.get(SESSION_COOKIE))
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"ok": True}


@app.get("/api/auth/me")
def api_me(request: Request):
    return {"user": _session_user(request)}


@app.get("/api/auth/config")
def api_auth_config():
    return {
        "google_client_id": auth_mod.get_setting("google_client_id"),
        "google_ready": bool(auth_mod.get_setting("google_client_id")),
    }


@app.post("/api/auth/google-config")
def api_google_config(body: dict):
    """Lưu Google Client ID (bảng app_settings, có hiệu lực ngay, không cần restart)."""
    cid = str(body.get("client_id", "")).strip()
    auth_mod.set_setting("google_client_id", cid)
    return {"google_ready": bool(cid)}


@app.post("/api/auth/google")
def api_google(body: dict, response: Response, request: Request):
    """Nhận Google ID token: đã đăng nhập → GẮN vào profile; chưa → đăng nhập/đăng ký."""
    import requests as _requests

    cred = str(body.get("credential") or "")
    client_id = auth_mod.get_setting("google_client_id")
    if not client_id:
        raise HTTPException(status_code=400,
                            detail="Chưa cấu hình Google Client ID trong Cài đặt.")
    if not cred:
        raise HTTPException(status_code=400, detail="Thiếu credential từ Google.")
    try:
        resp = _requests.get("https://oauth2.googleapis.com/tokeninfo",
                             params={"id_token": cred}, timeout=10)
        info = resp.json()
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502,
                            detail=f"Không xác minh được Google: {exc}")
    if resp.status_code !=200 or "sub" not in info:
        raise HTTPException(status_code=400,
                            detail=info.get("error_description") or "Token Google không hợp lệ.")
    if str(info.get("aud", "")) != str(client_id):
        raise HTTPException(status_code=400, detail="Client ID không khớp cấu hình.")

    sub = str(info["sub"])
    email = str(info.get("email") or "")
    name = str(info.get("name") or email.split("@")[0] or "Người dùng Google")
    picture = str(info.get("picture") or "")

    current = _session_user(request)
    if current:
        try:
            auth_mod.link_google(current["id"], sub, email, name, picture)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        return {"user": auth_mod.user_by_id(current["id"]), "linked": True}

    user = auth_mod.login_or_register_google(sub, email, name, picture)
    _set_session_cookie(response, auth_mod.create_session(user["id"]))
    return {"user": user, "linked": False}


@app.put("/api/auth/profile")
def api_profile(request: Request, body: dict):
    user = _require_user(request)
    try:
        return {"user": auth_mod.update_profile(
            user["id"],
            display_name=body.get("display_name"),
            email=body.get("email"),
            avatar_color=body.get("avatar_color"),
        )}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/auth/password")
def api_password(request: Request, body: dict):
    user = _require_user(request)
    try:
        auth_mod.change_password(
            user["id"], body.get("old_password", ""), body.get("new_password", ""))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"ok": True}


@app.post("/api/auth/set-password")
def api_set_password(request: Request, body: dict):
    """Đặt mật khẩu lần đầu cho tài khoản Google-only (để còn ngắt kết nối được)."""
    user = _require_user(request)
    try:
        auth_mod.set_password(user["id"], body.get("password", ""))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"ok": True}


@app.post("/api/auth/unlink-google")
def api_unlink_google(request: Request):
    user = _require_user(request)
    try:
        auth_mod.unlink_google(user["id"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"user": auth_mod.user_by_id(user["id"])}


@app.post("/api/auth/delete")
def api_delete_account(request: Request, response: Response, body: dict):
    user = _require_user(request)
    try:
        auth_mod.delete_account(user["id"], password=body.get("password"))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    auth_mod.revoke_token(request.cookies.get(SESSION_COOKIE))
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"ok": True}


# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------
database.init_db()
auth_mod.init_auth()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
