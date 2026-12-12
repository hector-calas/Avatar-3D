@echo off
setlocal
cd /d "%~dp0.."
title Administracion Avatar 3D (local)
rem Aplicacion de administracion: SOLO en este equipo, nunca se sube al servidor (docs/transversal/administracion.md).
python -c "import fastapi, uvicorn, psycopg" >nul 2>nul || python -m pip install -r backend\requirements.txt
python -m admin
pause
