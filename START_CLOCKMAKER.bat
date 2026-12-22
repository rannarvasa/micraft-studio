@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto :neednode
node -e "process.exit(parseInt(process.versions.node)>=22?0:1)"
if errorlevel 1 goto :neednode
if exist "dist\index.html" goto :ready
where npm >nul 2>&1
if errorlevel 1 goto :neednode
echo Building the missing web bundle. Internet is needed for the first dependency installation.
call npm ci
if errorlevel 1 goto :failed
call npm run build
if errorlevel 1 goto :failed
:ready
echo Keep this window open. Press Ctrl+C here to stop Blockstory Studio.
set HOST=127.0.0.1
set PORT=3000
node scripts\serve.mjs --open --clockmaker
if errorlevel 1 goto :failed
exit /b 0
:neednode
echo Install Node.js 24 LTS from https://nodejs.org/ then run this file again.
pause
exit /b 1
:failed
echo Could not start. If port 3000 is in use, close the previous studio window first.
pause
exit /b 1
