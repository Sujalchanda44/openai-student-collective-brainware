@echo off
setlocal
pushd "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python run_local.py
) else (
  py -3 run_local.py
)
if errorlevel 1 pause
popd
