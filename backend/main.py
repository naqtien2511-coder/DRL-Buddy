"""Smart DRL, Backend FastAPI thuần REST API (JSON), prefix /api/v1.

Chạy:
    uvicorn backend.main:app --host 0.0.0.0 --port 8000

- Pydantic v2 validate chặt dữ liệu đầu vào (đặc biệt hcmus_sync.json)
- CORS bật sẵn cho Frontend (React/Vite) gọi chéo cổng khi dev
- Nếu frontend/dist tồn tại → SPA được phục vụ tại "/" (fallback index.html)
"""
from __future__ import annotations

from pathlib import Path
from contextlib import asynccontextmanager
import re
import secrets

from drl.academic_scope import academic_owner
from backend.deps import _session_user
from starlette.concurrency import run_in_threadpool

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.v1 import api_router
from backend.extension_app import extension_app, SiteCORSMiddleware
from backend.v1.extension import extension_zip

BASE_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = BASE_DIR / "frontend" / "dist"

@asynccontextmanager
async def lifespan(app):
    # Also migrate when launched directly with uvicorn backend.main:app.
    from drl.storage import initialize_storage
    await run_in_threadpool(initialize_storage)
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Smart DRL API",
    description="REST API cho Smart DRL Assistant – HCMUS (bản web React).",
    version="1.0.0",
    docs_url="/api/v1/docs",
    openapi_url="/api/v1/openapi.json",
)

# --- CORS: Frontend dev (Vite :5173) gọi API mượt mà, cookie vẫn hoạt động ---
app.add_middleware(
    SiteCORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|\[[0-9a-fA-F:]+\])(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def _no_cache_index(request: Request, call_next):
    """Keep the entrypoint and live API state out of browser/proxy caches."""
    path = request.url.path
    if path.startswith('/api/'):
        user = await run_in_threadpool(_session_user, request)
        guest = request.cookies.get('drl_guest_scope', '')
        fresh_guest = not re.fullmatch(r'[A-Za-z0-9_-]{43}', guest)
        if fresh_guest:
            guest = secrets.token_urlsafe(32)
        owner = f"user:{user['id']}" if user else f"guest:{guest}"
        # ContextVars are copied into FastAPI's sync endpoint threadpool.
        with academic_owner(owner):
            resp = await call_next(request)
        if not user and fresh_guest:
            resp.set_cookie('drl_guest_scope', guest, max_age=30*86400,
                            httponly=True, samesite='lax', secure=request.url.scheme == 'https', path='/')
    else:
        resp = await call_next(request)
    if path == "/" or path.endswith(".html") or path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


@app.get("/health")
def health_root():
    """Compat với cấu hình deploy cũ (Render health check)."""
    return {"status": "ok"}


# Extension routes precede the SPA catch-all; other APIs retain their CORS/auth behavior.
app.mount("/api/v1/extension", extension_app)
app.add_api_route("/api/extension/download", extension_zip, methods=["GET"], tags=["extension"])

# --- Toàn bộ endpoint nghiệp vụ dưới /api/v1 ---
app.include_router(api_router, prefix="/api/v1")


# --- SPA React (frontend/dist) ---
if DIST_DIR.is_dir():
    if (DIST_DIR / "assets").is_dir():
        app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")),
                  name="spa-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        if full_path.startswith(("api/", "health")):
            raise HTTPException(status_code=404, detail="Not Found")
        candidate = DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
