@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  py -3 launch.py
) else (
  where python >nul 2>&1
  if %ERRORLEVEL% EQU 0 (
    python launch.py
  ) else (
    echo Python 3 is not available. Open index.html or install Python 3 to use the local launcher.
    pause
  )
)
