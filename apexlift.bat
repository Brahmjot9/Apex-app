@echo off
title ApexLift Workout App
cd /d "%~dp0"
echo Starting ApexLift...
echo Keep this window open while using the app. Press Ctrl+C to stop.
echo.
call npx vite --open
pause
