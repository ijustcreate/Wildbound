@echo off
setlocal
cd /d "%~dp0"
if exist "%~dp0electron.exe" if exist "%~dp0resources\app\main.cjs" (
  start "" "%~dp0electron.exe" "%~dp0resources\app"
  exit /b
)
if not exist "%~dp0node_modules\electron\dist\electron.exe" (
  echo Source checkout only. Run npm ci in this isolated Link Play branch first.
  pause
  exit /b 1
)
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0"
