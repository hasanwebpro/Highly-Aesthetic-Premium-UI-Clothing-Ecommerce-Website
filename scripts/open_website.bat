@echo off
setlocal enabledelayedexpansion
title Bukharis - Open Website
color 0A

echo.
echo  =============================================================
echo   Bukharis Store - Opening your site to the public
echo  =============================================================
echo.

set "ROOT=%~dp0.."
set "BACKEND=%ROOT%\backend"
set "FRONTEND=%ROOT%\frontend"
set "SCRIPTS=%~dp0"
set "CLOUDFLARED=%BACKEND%\bin\cloudflared\cloudflared.exe"
set "TUNNEL_LOG=%TEMP%\bukharis_tunnel.log"

if not exist "%CLOUDFLARED%" (
    echo  ERROR: cloudflared.exe not found at:
    echo    %CLOUDFLARED%
    echo  Ask Claude to reinstall it, or download it yourself from:
    echo    https://github.com/cloudflare/cloudflared/releases/latest
    pause
    exit /b 1
)

echo  [1/5] Checking port 8000 is free...
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue) { exit 1 } else { exit 0 }"
if errorlevel 1 (
    echo.
    echo  ERROR: something is already using port 8000.
    echo  If start.bat / your normal dev backend is running, close it first
    echo  - this site and that one can't both use port 8000 at the same time.
    pause
    exit /b 1
)

echo  [2/5] Building the frontend  (this takes ~20-30s)...
cd /d "%FRONTEND%"
call npm run build
if errorlevel 1 (
    echo.
    echo  ERROR: frontend build failed - see the error above.
    pause
    exit /b 1
)

echo.
echo  [3/5] Preparing the backend  (migrations + static files)...
cd /d "%BACKEND%"
set "DJANGO_SETTINGS_MODULE=config.settings.selfhost"
venv\Scripts\python.exe manage.py migrate --noinput
if errorlevel 1 (
    echo.
    echo  ERROR: database migration failed - see the error above.
    pause
    exit /b 1
)
venv\Scripts\python.exe manage.py collectstatic --noinput
if errorlevel 1 (
    echo.
    echo  ERROR: collectstatic failed - see the error above.
    pause
    exit /b 1
)

echo.
echo  [4/5] Starting the server on this machine...
start "Bukharis - Self-Host Server" cmd /k "cd /d "%BACKEND%" && set "DJANGO_SETTINGS_MODULE=config.settings.selfhost" && echo Bukharis server starting - close this window to take the site OFFLINE && venv\Scripts\python.exe -m waitress --host=0.0.0.0 --port=8000 config.wsgi:application"

echo  Waiting for the server to come up...
timeout /t 6 /nobreak >nul

echo.
echo  [5/5] Opening your site to the public...
start "Bukharis - Public Tunnel" powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPTS%_run_tunnel.ps1" -Cloudflared "%CLOUDFLARED%" -LogFile "%TUNNEL_LOG%"

echo  Waiting for your public link to become reachable...
echo  (can take up to 90s if your network's DNS is slow - won't open a dead page)
for /f "delims=" %%U in ('powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPTS%_wait_and_open.ps1" -LogFile "%TUNNEL_LOG%"') do set "TUNNEL_RESULT=%%U"

echo.
echo  =============================================================
echo %TUNNEL_RESULT% | findstr /b "READY:" >nul
if not errorlevel 1 (
    set "PUBLIC_URL=%TUNNEL_RESULT:READY:=%"
    echo   Your site is LIVE at:
    echo     !PUBLIC_URL!
    echo   Opened it in your browser automatically.
    goto :summary
)

echo %TUNNEL_RESULT% | findstr /b "SLOW:" >nul
if not errorlevel 1 (
    set "PUBLIC_URL=%TUNNEL_RESULT:SLOW:=%"
    echo   Your link is live but your network's DNS is still catching up:
    echo     !PUBLIC_URL!
    echo   Wait 30-60 more seconds, then open that link yourself -
    echo   it wasn't opened automatically to avoid showing you a dead page.
    goto :summary
)

echo   Could not detect the public link within 30s.
echo   Check the "Bukharis - Public Tunnel" window for it manually -
echo   it may just need a few more seconds to connect.

:summary
echo.
echo   To take your site OFFLINE again, run close_website.bat
echo   (or just close both of those windows yourself)
echo  =============================================================
echo.
pause
