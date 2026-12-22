@echo off
setlocal
call "%~dp0env.cmd"
if not exist frontend\dist\index.html call npm.cmd --prefix frontend run build
if not exist frontend\dist\index.html exit /b 1
python -m backend.launch
if errorlevel 1 pause
