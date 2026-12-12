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
  echo [AVISO] Python no esta instalado: sin el servidor tus islas capturadas solo se guardan en este navegador.
) else (
  python -c "import fastapi, uvicorn, psycopg, psycopg_pool" >nul 2>nul
  if errorlevel 1 (
    echo Instalando el servidor ^(fastapi, uvicorn, psycopg^)...
    python -m pip install -r backend\requirements.txt
  )
  where docker >nul 2>nul
  if errorlevel 1 (
    echo [AVISO] Docker no esta instalado: el servidor necesita PostgreSQL ^(contenedor avatar3d-bd-local^). Sin el, cuentas e inventario no funcionan.
  ) else (
    docker start avatar3d-bd-local >nul 2>nul || docker run -d --name avatar3d-bd-local -e POSTGRES_USER=avatar3d -e POSTGRES_PASSWORD=local -e POSTGRES_DB=avatar3d -p 127.0.0.1:55432:5432 -v avatar3d_bd_local:/var/lib/postgresql/data postgres:16-alpine >nul
    set AVATAR3D_BD=postgresql://avatar3d:local@127.0.0.1:55432/avatar3d
    echo Iniciando el servidor ^(puerto 8000, base PostgreSQL local en el puerto 55432^)...
    set AVATAR3D_ADMIN=1
    start "Avatar 3D - servidor" /min python -m uvicorn backend.servidor:app --host 127.0.0.1 --port 8000
  )
)

echo Iniciando la aplicacion... se abrira el navegador. Cierra esta ventana para detenerla.
call npm run dev -- --open
pause
