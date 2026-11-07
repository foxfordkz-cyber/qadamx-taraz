@echo off
cd /d "%~dp0"
"apps\api\.venv\Scripts\python.exe" "scripts\local_runtime.py" start
if errorlevel 1 pause
