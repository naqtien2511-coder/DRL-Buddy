"""Gộp toàn bộ router con thành api_router (/api/v1)."""
from __future__ import annotations

from fastapi import APIRouter

from . import (
    activities,
    chat,
    auth,
    crawler,
    criteria,
    dashboard,
    health,
    ingest,
    ml,
    ocr,
    profile,
    roadmap,
    schedule,
    sync,
)

api_router = APIRouter()

# THỨ TỰ QUAN TRỌNG: đường cố định trước đường động (/activities/merge vs /{id})
for _m in (
    health,
    chat,
    roadmap,
    dashboard,
    profile,
    sync,
    activities,
    schedule,
    criteria,
    crawler,
    ingest,
    ml,
    ocr,
    auth,
):
    api_router.include_router(_m.router)

__all__ = ["api_router"]
