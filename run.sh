#!/usr/bin/env bash
# ============================================================
#  Smart DRL Assistant – FULLSTACK (FastAPI REST + React SPA)
#  Chạy:  bash run.sh   →  http://localhost:8000
# ============================================================
set -e
cd "$(dirname "$0")"

echo "=========================================================="
echo "   Smart DRL Assistant – Backend API + Frontend SPA"
echo "=========================================================="

echo "[1/4] Kiểm tra Python..."
command -v python3 >/dev/null 2>&1 || {
  echo "  [LỖI] Chưa cài Python 3. Tải tại https://www.python.org/downloads/"; exit 1;
}
python3 --version

echo "[2/4] Cài thư viện Python (lần đầu 1-3 phút)..."
python3 -m pip install --quiet --no-warn-script-location --disable-pip-version-check \
  -r requirements.txt

echo "[3/4] Build Frontend (React + Vite + Tailwind)..."
if [ -f frontend/package.json ]; then
  if [ ! -d frontend/node_modules ]; then
    (cd frontend && npm install --no-audit --no-fund)
  fi
  (cd frontend && npm run build)
else
  echo "  (bỏ qua — không có frontend/)"
fi

echo "[4/4] Khởi động Backend tại http://localhost:8000 (Ctrl+C để dừng)..."
echo "  REST API:  http://localhost:8000/api/v1/..."
echo "  Swagger:   http://localhost:8000/api/v1/docs"
echo "  SPA:       http://localhost:8000/"
exec python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
