@echo off
chcp65001 >nul
setlocal
cd /d "%~dp0"
title Smart DRL Assistant - Web FastAPI

echo ==========================================================
echo    Smart DRL Assistant - Web FastAPI
echo ==========================================================

echo [1/3] Kiem tra Python...
python --version >nul 2>&1
if errorlevel1 (
    echo    [LOI] Chua cai Python hoac Python chua co trong PATH.
    echo    Tai tai: https://www.python.org/downloads/
    pause
    exit /b1
)
python --version

echo [2/3] Cai thu vien (lan dau1-3 phut)...
python -m pip install --quiet --no-warn-script-location -r requirements.txt
if errorlevel1 (
    echo    [LOI] Cai thu vien that bai.
    pause
    exit /b1
)

echo [3/3] Khoi dong tai http://localhost:8000 (Ctrl+C de dung)...
python -m uvicorn api:app --host0.0.0.0 --port8000
pause
