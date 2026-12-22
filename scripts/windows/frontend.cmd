@echo off
call "%~dp0env.cmd"
cd frontend
call npm.cmd run dev
