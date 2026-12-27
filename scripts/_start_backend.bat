@echo off
title Bukharis - Django Backend
color 0B
cd /d "%~dp0..\backend"
echo.
echo  Django Backend starting at http://localhost:8000
echo  Close this window to stop the server.
echo.
venv\Scripts\python.exe manage.py runserver
pause
