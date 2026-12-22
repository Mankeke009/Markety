@echo off
setlocal
call "%~dp0env.cmd"
set "POS_PROFILE=demo_minimarket"
python -m backend.demo || exit /b 1
call "%~dp0iniciar.cmd"
