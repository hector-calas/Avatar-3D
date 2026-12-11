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

where python >nul 2>nul
if errorlevel 1 (
  echo [AVISO] Python no esta instalado: sin el servidor de inventarios tus islas capturadas solo se guardan en este navegador.
) else (
  python -c "import fastapi, uvicorn" >nul 2>nul
  if errorlevel 1 (
    echo Instalando el servidor de inventarios ^(fastapi, uvicorn^)...
    python -m pip install -r backend\requirements.txt
  )
  echo Iniciando el servidor de inventarios ^(puerto 8000, datos en backend\datos^)...
  set AVATAR3D_ADMIN=1
  start "Avatar 3D - servidor" /min python -m uvicorn backend.servidor:app --host 127.0.0.1 --port 8000
)

echo Iniciando la aplicacion... se abrira el navegador. Cierra esta ventana para detenerla.
call npm run dev -- --open
pause
