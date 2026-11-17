@echo off
cd /d "%~dp0"
if not exist "tmp\gemini-browser-20261115\cloud-grant.json" goto ordinary
echo QadamX local mode:
echo [1] AI + Voice TEST - synthetic data, Gemini budget applies
echo [2] Original local data - manual sales and offline rules
choice /C 12 /N /M "Select 1 or 2: "
if errorlevel 2 goto ordinary
call START_QADAM_AI_TEST.cmd
exit /b
:ordinary
"apps\api\.venv\Scripts\python.exe" "scripts\local_runtime.py" start
if errorlevel 1 pause
