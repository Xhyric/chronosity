@echo off
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1
if errorlevel 1 (
  echo MSVC build tools not found. Install Visual Studio Build Tools 2022.
  exit /b 1
)
cd /d "%~dp0.."
call npm run app:build
