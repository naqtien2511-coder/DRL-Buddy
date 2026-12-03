"""POST /api/v1/sync, đồng bộ gói hcmus_sync.json (validate Pydantic v2 CHẶT)."""
from __future__ import annotations

from fastapi import APIRouter

from ..deps import _clean
from ..schemas import SyncRequest, SyncResponse

router = APIRouter(tags=["sync"])


@router.post("/sync", response_model=SyncResponse)
def sync(req: SyncRequest) -> SyncResponse:
    """Nhận gói JSON Schema2, Pydantic chặn cấu trúc thiếu/rỗng,
    sau đó vẫn chạy validate + apply như bản cũ (100% logic nghiệp vụ)."""
    from drl import ui_common as ui

    payload = req.payload.model_dump()
    ok, errors = ui.validate_sync_payload(payload)
    if not ok:
        return SyncResponse(ok=False, errors=errors)
    result = ui.apply_sync_payload(payload)
    return SyncResponse(ok=True, result=_clean(result))
