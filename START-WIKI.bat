@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install the LTS version from https://nodejs.org and open this file again.
  pause
  exit /b 1
)
if not exist node_modules call npx --yes pnpm@10.28.0 install
if errorlevel 1 (
  echo The dependencies could not be installed.
  pause
  exit /b 1
)
call npx --yes pnpm@10.28.0 dev --open
pause
