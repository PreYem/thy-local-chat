@echo off
cd /d "%~dp0"
node scripts/dev-all.mjs
echo.
echo Dev server and SearXNG stopped.
pause