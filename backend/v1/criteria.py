"""Quy chế ĐRL: danh mục tiêu chí + nạp khung."""
from __future__ import annotations

from fastapi import APIRouter

from drl import database

from ..deps import _clean

router = APIRouter(prefix="/criteria", tags=["criteria"])


@router.get("")
def list_criteria():
    df = database.get_criteria()
    items = df.to_dict("records") if df is not None and not df.empty else []
    return {"items": _clean(items)}


@router.post("/framework")
def load_framework():
    n = database.ensure_rule_framework()
    return {"ok": True, "loaded": int(n or 0)}
