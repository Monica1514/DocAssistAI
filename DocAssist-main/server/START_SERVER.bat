@echo off
echo ========================================
echo Starting PDF Navigator Server
echo ========================================
echo.
cd /d "%~dp0"
echo Current directory: %CD%
echo.
echo Starting server...
echo (Press Ctrl+C to stop the server)
echo.
node index.js
pause






