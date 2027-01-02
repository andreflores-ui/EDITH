@echo off
chcp 65001 >nul
cd /d "%~dp0"
title JARVIS - Central de Operacoes
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0desktop\setup.ps1"
if errorlevel 1 (
 echo.
 echo Nao foi possivel iniciar. Confira a mensagem acima.
 pause
)
