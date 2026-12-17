@echo off
setlocal
cd /d "%~dp0"
node scripts\test-100-enemies.mjs
pause
