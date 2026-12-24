@echo off
cd /d %~dp0
echo This will build CP33, apply remote D1 migrations, and deploy to your Cloudflare account.
echo Make sure wrangler.production.jsonc contains the real database_id, not all zeros.
pause
call npm run build
if errorlevel 1 goto :failed
call npm run db:migrate:remote
if errorlevel 1 goto :failed
call npm run deploy
if errorlevel 1 goto :failed
echo.
echo Deploy finished.
pause
goto :eof
:failed
echo.
echo Deploy stopped because a step failed. Copy the error above and send it for help.
pause
