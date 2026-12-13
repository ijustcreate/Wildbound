@echo off
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:4387/ 2>nul | findstr /C:"Wildbound" >nul
if not errorlevel 1 (
  start "" http://127.0.0.1:4387/
  exit /b
)
echo Keep this window open while reviewing items.
node scripts/item-review.cjs --open
if errorlevel 1 pause
