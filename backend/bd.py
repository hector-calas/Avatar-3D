"""
Acceso a la base de datos (PostgreSQL). Spec: docs/transversal/cuentas_y_datos.md §3.

El resto del servidor no abre conexiones ni crea tablas: pide una conexión con `with bd.conexion() as c:` (confirma al salir y deshace
si hubo una excepción) y el esquema lo ponen las migraciones numeradas de `backend/migraciones/NNN_nombre.sql`, que se aplican solas,
una vez cada una y en orden, al arrancar (con un cerrojo, para que dos procesos no las apliquen a la vez).

Variable de entorno AVATAR3D_BD = URL de conexión (por defecto postgresql://avatar3d@localhost:5432/avatar3d).
"""
import os
import threading
import time
from pathlib import Path

import psycopg
from psycopg_pool import ConnectionPool

URL = os.environ.get("AVATAR3D_BD", "postgresql://avatar3d@localhost:5432/avatar3d")
MIGRACIONES = Path(__file__).parent / "migraciones"
CERROJO_MIGRAR = 727301                      # número cualquiera para pg_advisory_lock

_pool: ConnectionPool | None = None
_candado = threading.Lock()


def migrar(c: psycopg.Connection) -> list[str]:
    """Aplica las migraciones que faltan; devuelve los nombres de las aplicadas."""
    c.execute("SELECT pg_advisory_lock(%s)", (CERROJO_MIGRAR,))
    try:
        c.execute("CREATE TABLE IF NOT EXISTS migraciones (version TEXT PRIMARY KEY, aplicada BIGINT NOT NULL)")
        c.commit()
        hechas = {f[0] for f in c.execute("SELECT version FROM migraciones")}
        nuevas = []
        for f in sorted(MIGRACIONES.glob("*.sql")):
            if f.stem in hechas:
                continue
            c.execute(f.read_text(encoding="utf-8"))
            c.execute("INSERT INTO migraciones (version, aplicada) VALUES (%s, %s)", (f.stem, int(time.time())))
            c.commit()                       # cada migración es una transacción: o entra entera o no entra
            nuevas.append(f.stem)
        return nuevas
    finally:
        c.rollback()
        c.execute("SELECT pg_advisory_unlock(%s)", (CERROJO_MIGRAR,))
        c.commit()


def iniciar(esperar_s: float = 30) -> None:
    """Abre el pool y migra. Reintenta unos segundos: al arrancar con docker compose la base puede tardar en aceptar conexiones."""
    global _pool
    with _candado:
        if _pool is not None:
            return
        limite = time.time() + esperar_s
        while True:
            try:
                with psycopg.connect(URL, connect_timeout=5) as c:
                    migrar(c)
                break
            except psycopg.OperationalError:
                if time.time() > limite:
                    raise
                time.sleep(1)
        _pool = ConnectionPool(URL, min_size=1, max_size=int(os.environ.get("AVATAR3D_BD_MAX", "10")), open=True)


def conexion():
    """Contexto: una conexión del pool (confirma al salir; deshace si hay excepción)."""
    if _pool is None:
        iniciar()
    return _pool.connection()


def cerrar() -> None:
    """Cierra el pool (al apagar el servidor o al terminar un script)."""
    global _pool
    with _candado:
        if _pool is not None:
            _pool.close()
            _pool = None
