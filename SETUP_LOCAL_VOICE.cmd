@echo off
cd /d "%~dp0"
"apps\api\.venv\Scripts\python.exe" "scripts\setup_local_voice.py"
pause
