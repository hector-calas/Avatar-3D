@echo off
setlocal
cd /d "%~dp0"
title Face3D - formas de cabeza y peinados

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js no esta instalado. Descargalo en https://nodejs.org ^(version 18 o superior^) y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias ^(solo la primera vez, necesita internet^)...
  call npm install
  if errorlevel 1 (
    echo [ERROR] Fallo npm install.
    pause
    exit /b 1
  )
)

echo Iniciando la aplicacion... se abrira el navegador. Cierra esta ventana para detenerla.
call npm run dev -- --open
pause
