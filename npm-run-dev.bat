@echo off
echo Starting your React project...

REM The 'cd' command is not strictly necessary here because the batch file
REM is already in the project's root, but it can be useful for clarity
REM or if you ever move the batch file without updating its contents relative to npm.
REM cd /d "%~dp0"

start /B npm run dev
timeout /t 5 >nul
REM Adjust the timeout if your project takes longer/shorter to start.
REM This gives the server time to spin up before the browser opens.

echo.
echo Your React project is attempting to start in your browser.
echo Close this window to stop the server.
pause