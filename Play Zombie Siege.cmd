@echo off
setlocal
cd /d "%~dp0"
echo Wildbound - Homestead zombie siege
echo Temporary test character, keyboard controls, muted audio.
echo.
echo   1    10 zombies
echo   2    25 zombies
echo   3    50 zombies
echo   4    75 zombies
echo   5   100 zombies in four waves of 25
echo.
choice /c 12345Q /n /m "Choose 1-5 or Q to quit "
set "selection=%errorlevel%"
set "count="
if "%selection%"=="1" set "count=10"
if "%selection%"=="2" set "count=25"
if "%selection%"=="3" set "count=50"
if "%selection%"=="4" set "count=75"
if "%selection%"=="5" set "count=100"
if not defined count exit /b 0
set ELECTRON_RUN_AS_NODE=
"node_modules\electron\dist\electron.exe" . --mute-audio --gameplay-fps-test --play-siege=%count%
if errorlevel 1 pause

