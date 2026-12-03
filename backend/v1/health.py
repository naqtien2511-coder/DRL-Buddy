"""GET /api/v1/health, kiểm tra sống + định nghĩa bài toán."""
from __future__ import annotations

from fastapi import APIRouter

from drl import optimization_problem as op

from ..schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/roadmap/problem")
def problem():
    """Định nghĩa bài toán tối ưu lộ trình ĐRL."""
    return op.PROBLEM_DEFINITION
