@echo off
cd /d "%~dp0"
set "QADAM_ACCEPTANCE_HOME=%~dp0tmp\gemini-browser-20261115"
"apps\api\.venv\Scripts\python.exe" "scripts\local_runtime.py" stop
if errorlevel 1 pause
