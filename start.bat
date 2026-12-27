@echo off
setlocal enabledelayedexpansion
title Bukharis Store - Setup ^& Start
color 0A

echo.
echo  =============================================================
echo   Bukharis Store - Auto Setup ^& Launch
echo  =============================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1"

pause
