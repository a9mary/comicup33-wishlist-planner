@echo off
cd /d %~dp0
echo Building CP33...
call npm run build
if errorlevel 1 goto :failed
echo Applying local D1 migrations...
call npm run db:migrate:local
if errorlevel 1 goto :failed
echo Starting local preview. Press Ctrl+C to stop.
call npm run dev
goto :eof
:failed
echo.
echo Something failed. Copy the error above and send it for help.
pause
