@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js para usar esta herramienta. & pause & exit /b 1)
node herramientas\recursos.mjs library
set "resultado=%errorlevel%"
pause
exit /b %resultado%
