@echo off
cd /d "%~dp0"
chcp 65001 >nul
node admin-local.cjs
if errorlevel 1 pause
