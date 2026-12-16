
@echo off
title STP AI Monitor Launcher

echo ====================================
echo       STP AI MONITOR
echo ====================================

cd /d "%~dp0"

echo Starting FastAPI Backend...
start "STP Backend" cmd /k "cd /d ""%~dp0"" && call ""%~dp0venv\Scripts\activate.bat"" && python run_app.py"

echo Starting React Frontend...
start "STP Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo Waiting for servers to start...
timeout /t 8 /nobreak >nul

echo Opening STP AI Monitor...
start "" http://localhost:5173

echo.
echo STP AI Monitor launch commands completed.
pause
