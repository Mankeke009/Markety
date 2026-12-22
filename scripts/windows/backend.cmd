@echo off
call "%~dp0env.cmd"
python -m alembic upgrade head || exit /b 1
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765
