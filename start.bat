@echo off
echo.
echo   ╔══════════════════════════════════════╗
echo   ║      JETSTEREO SHOP v2.0 (PG)       ║
echo   ╚══════════════════════════════════════╝
echo.
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo   ERROR: Node.js no esta instalado.
    echo   Descargalo desde: https://nodejs.org
    pause & exit /b 1
)
if not exist ".env" (
    echo   AVISO: No existe el archivo .env
    copy .env.example .env
    echo   Se creo .env desde .env.example
    echo   Editalo con tu DATABASE_URL antes de continuar.
    pause & exit /b 1
)
if not exist "node_modules\" (
    echo   Instalando dependencias...
    npm install
)
echo   Servidor iniciado en: http://localhost:3000
echo   Presiona Ctrl+C para detener
echo.
node server.js
pause
