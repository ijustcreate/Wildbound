@echo off
cd /d "%~dp0"
start "Wild Lands queue" /min node bridge.cjs
timeout /t 2 /nobreak >nul
start "" "%~dp0index.html"
