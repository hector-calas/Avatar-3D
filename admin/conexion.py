"""
Conexión de la aplicación de administración a la base PostgreSQL del VPS. Spec: docs/transversal/administracion.md §1.

Esta aplicación es LOCAL: nunca se sube al servidor. La base no publica ningún puerto, así que se llega a ella con un túnel SSH hasta la
IP interna del contenedor `avatar3d-db`. Al arrancar se hacen dos conexiones SSH (con clave SSH no piden nada; con contraseña la piden
en esta ventana):
  1. una consulta que devuelve la IP interna del contenedor y la contraseña de la base (`bd_clave`, solo se guarda en memoria);
  2. el túnel (`ssh -N -L`), que queda abierto mientras la aplicación corre.
Para pruebas y desarrollo, `ADMIN_BD` (una URL de PostgreSQL) se usa tal cual, sin SSH.

Variables: ADMIN_IP (por defecto 72.62.177.15), ADMIN_USUARIO (root), ADMIN_PUERTO_SSH (22), ADMIN_CARPETA (/opt/apps/avatar3d), ADMIN_BD.
"""
import os
import socket
import subprocess
import time
from contextlib import contextmanager

import psycopg

IP = os.environ.get("ADMIN_IP", "72.62.177.15")
USUARIO = os.environ.get("ADMIN_USUARIO", "root")
PUERTO_SSH = os.environ.get("ADMIN_PUERTO_SSH", "22")
CARPETA = os.environ.get("ADMIN_CARPETA", "/opt/apps/avatar3d")

_dsn: str | None = os.environ.get("ADMIN_BD")
_tunel: subprocess.Popen | None = None


class ErrorConexion(Exception):
    pass


def _puerto_libre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def abrir() -> str:
    """Deja lista la conexión (túnel incluido) y devuelve una descripción para mostrar. Lanza ErrorConexion si algo falla."""
    global _dsn, _tunel
    if _dsn:
        return "base indicada en ADMIN_BD (sin túnel SSH)"
    destino = f"{USUARIO}@{IP}"
    # comillas simples solo: la línea de comandos de Windows trocea las dobles
    remoto = f"docker inspect -f '{{{{range .NetworkSettings.Networks}}}}{{{{.IPAddress}}}}{{{{end}}}}' avatar3d-db && cat {CARPETA}/bd_clave"
    print(f"Conectando con {destino} (si pide contraseña, escríbela aquí)...")
    r = subprocess.run(["ssh", "-p", PUERTO_SSH, destino, remoto], stdout=subprocess.PIPE, text=True)   # stdin y stderr heredados: la contraseña se pide en esta ventana
    lineas = r.stdout.split()
    if r.returncode != 0 or len(lineas) < 2:
        raise ErrorConexion("No se pudo leer la IP de la base y su contraseña por SSH (¿contenedor avatar3d-db en marcha? ¿clave SSH correcta?).")
    ip_bd, clave = lineas[0], lineas[1]
    local = _puerto_libre()
    print("Abriendo el túnel a la base (si pide contraseña, escríbela de nuevo)...")
    _tunel = subprocess.Popen(["ssh", "-N", "-L", f"127.0.0.1:{local}:{ip_bd}:5432", "-o", "ExitOnForwardFailure=yes",
                               "-o", "ServerAliveInterval=30", "-p", PUERTO_SSH, destino])
    fin = time.time() + 90
    while time.time() < fin:
        if _tunel.poll() is not None:
            raise ErrorConexion("El túnel SSH se cerró al abrirse.")
        try:
            with socket.create_connection(("127.0.0.1", local), timeout=1):
                break
        except OSError:
            time.sleep(0.5)
    else:
        cerrar()
        raise ErrorConexion("El túnel SSH no llegó a abrirse en 90 s.")
    _dsn = f"postgresql://avatar3d:{clave}@127.0.0.1:{local}/avatar3d"
    return f"túnel SSH a {destino} (puerto local {local})"


def cerrar() -> None:
    global _tunel
    if _tunel and _tunel.poll() is None:
        _tunel.terminate()
    _tunel = None


def ssh_texto(remoto: str, entrada: str | None = None, timeout: int = 120) -> tuple[int, str]:
    """Ejecuta una orden en el VPS por SSH y devuelve (código de salida, salida estándar). `entrada` va por stdin (así los guiones
    con comillas no pasan por la línea de comandos de Windows). Sin clave SSH, la contraseña se pide en la ventana de la aplicación."""
    try:
        r = subprocess.run(["ssh", "-p", PUERTO_SSH, f"{USUARIO}@{IP}", remoto], input=entrada, stdout=subprocess.PIPE, text=True,
                           encoding="utf-8", errors="replace", timeout=timeout)
    except subprocess.TimeoutExpired:
        return 124, f"Sin respuesta en {timeout} s (¿estaba esperando la contraseña SSH en la ventana de la aplicación?)"
    return r.returncode, r.stdout


def ssh_a_archivo(remoto: str, ruta, timeout: int = 600) -> int:
    """Como ssh_texto, pero la salida (binaria) va directa a un archivo. Devuelve el código de salida."""
    try:
        with open(ruta, "wb") as f:
            return subprocess.run(["ssh", "-p", PUERTO_SSH, f"{USUARIO}@{IP}", remoto], stdout=f, timeout=timeout).returncode
    except subprocess.TimeoutExpired:
        return 124


@contextmanager
def bd():
    """Conexión nueva a la base (una por petición: son pocas). Confirma al salir sin error y deshace si lo hay."""
    if not _dsn:
        raise ErrorConexion("Sin conexión a la base: llama primero a conexion.abrir().")
    with psycopg.connect(_dsn, connect_timeout=10) as c:
        yield c
