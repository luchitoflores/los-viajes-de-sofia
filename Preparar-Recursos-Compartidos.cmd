@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js para preparar los recursos. & pause & exit /b 1)
node herramientas\recursos-compartidos.mjs prepare
set "resultado=%errorlevel%"
pause
exit /b %resultado%
