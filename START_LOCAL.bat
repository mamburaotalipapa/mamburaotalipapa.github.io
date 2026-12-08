@echo off
cd /d "%~dp0\backend"
if not exist node_modules (
  echo Installing FreshPalengke backend dependencies...
  call npm install
  if errorlevel 1 pause & exit /b 1
)
start "FreshPalengke v9.0 Local Backend" cmd /k npm start
timeout /t 3 >nul
start "" http://localhost:3000/
