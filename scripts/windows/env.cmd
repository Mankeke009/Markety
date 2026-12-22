@echo off
cd /d "%~dp0..\.."
set "PATH=%CD%\.venv\Scripts;%CD%\.tools\js\node-v22.22.0-win-x64;%CD%\.tools\git\cmd;%PATH%"
