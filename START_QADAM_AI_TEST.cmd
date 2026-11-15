@echo off
cd /d "%~dp0"
set "QADAM_ACCEPTANCE_HOME=%~dp0tmp\gemini-browser-20261115"
if not exist "%QADAM_ACCEPTANCE_HOME%\cloud-grant.json" (
  echo Authorized local AI test configuration is missing. No key or grant is created automatically.
  pause
  exit /b 1
)
"apps\api\.venv\Scripts\python.exe" "scripts\local_runtime.py" start
if errorlevel 1 pause
