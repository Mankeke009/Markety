@echo off
setlocal
call "%~dp0env.cmd"
title POS - Registro de prueba
if not exist frontend\dist\index.html call npm.cmd --prefix frontend run build
if not exist frontend\dist\index.html exit /b 1
python -m backend.launch --registro
if errorlevel 1 pause
