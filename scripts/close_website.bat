@echo off
title VOGUE - Close Website
color 0C

echo.
echo  =============================================================
echo   VOGUE Store - Taking your site offline
echo  =============================================================
echo.

taskkill /FI "WINDOWTITLE eq VOGUE - Public Tunnel*" /T /F >nul 2>&1
if %errorlevel%==0 (
    echo  Stopped: public tunnel
) else (
    echo  Public tunnel was not running.
)

taskkill /FI "WINDOWTITLE eq VOGUE - Self-Host Server*" /T /F >nul 2>&1
if %errorlevel%==0 (
    echo  Stopped: website server
) else (
    echo  Website server was not running.
)

echo.
echo  Your site is now offline. Run open_website.bat any time to bring it back.
echo  =============================================================
echo.
pause
