"""Thời khóa biểu: CRUD + lịch tuần/tháng (dùng lại calendar_view HTML sẵn có)."""
from __future__ import annotations

from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException

from drl import calendar_view as cv
from drl import database

from ..deps import _clean, _current_student
from ..schemas import OkResponse, ScheduleEntryIn, SchedulePatchIn

router = APIRouter(prefix="/schedule", tags=["schedule"])


@router.get("")
def list_schedule():
    sid, _ = _current_student()
    df = database.get_schedule(sid)
    items = df.to_dict("records") if df is not None and not df.empty else []
    for item, event in zip(items, cv.schedule_to_events(df)):
        if event.get("kind") != "personal":
            item["course_tone"] = event["course_tone"]
    return {"student_id": sid, "items": _clean(items)}


@router.get("/week")
def week(offset: int = 0):
    sid, _ = _current_student()
    df = database.get_schedule(sid)
    events = cv.schedule_to_events(df)
    week_start = (date.today() - timedelta(days=date.today().weekday())
                  + timedelta(weeks=int(offset)))
    html = cv.build_week_grid(events, week_start=week_start)
    return {"week_start": week_start.isoformat(), "html": html,
            "n_events": len(events)}


@router.get("/month")
def month(year: Optional[int] = None, month: Optional[int] = None):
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


@router.post("")
def add_entry(req: ScheduleEntryIn):
    sid, sem = _current_student()
    eid = database.add_schedule_entry(sid, sem, req.model_dump())
    return {"ok": True, "id": eid}


@router.patch("/{entry_id}")
def update_entry(entry_id: int, req: SchedulePatchIn) -> OkResponse:
    if not database.get_schedule_entry(entry_id):
        raise HTTPException(404, "Không tìm thấy mục lịch trong tài khoản của bạn.")
    database.update_schedule_entry(entry_id, req.updates)
    return {"ok": True}


@router.delete("/{entry_id}")
def delete_entry(entry_id: int) -> OkResponse:
    if not database.get_schedule_entry(entry_id):
        raise HTTPException(404, "Không tìm thấy mục lịch trong tài khoản của bạn.")
    database.delete_schedule_entry(entry_id)
    return {"ok": True}
