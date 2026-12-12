"""
Importa a PostgreSQL lo que el servidor guardaba antes en disco (C0, docs/transversal/cuentas_y_datos.md §5):
    <DATOS>/cuentas.db                       cuentas (SQLite) → tablas `cuentas` y `credenciales`
    <DATOS>/jugadores/<código>/inventario.json   objetos → tabla `objetos`
Las sesiones no se pasan (todos tendrán que volver a entrar). Se puede repetir: lo que ya está en la base se deja como está.

    python backend/importar.py [carpeta_de_datos]            (por defecto AVATAR3D_DATOS o backend/datos; la base, en AVATAR3D_BD)
    En el VPS:  docker exec avatar3d-api python importar.py /datos
"""
import json
import os
import sqlite3
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import psycopg.errors  # noqa: E402
import psycopg.types.json  # noqa: E402

try:
    from backend import bd  # noqa: E402
except ImportError:                                  # en el contenedor los archivos están sueltos en /app
    import bd  # noqa: E402


def importar(datos: Path) -> dict:
    n = {"cuentas": 0, "objetos": 0, "omitidos": 0}
    viejo = datos / "cuentas.db"
    with bd.conexion() as c:
        if viejo.exists():
            s = sqlite3.connect(viejo)
            try:
                for codigo, nombre, sal, clave, creada in s.execute("SELECT codigo, nombre, sal, clave, creada FROM cuentas"):
                    try:
                        with c.transaction():
                            cuenta = c.execute("INSERT INTO cuentas (codigo, nombre, creada) VALUES (%s, %s, %s) RETURNING id", (codigo, nombre, creada)).fetchone()[0]
                            c.execute("INSERT INTO credenciales (cuenta, sal, clave) VALUES (%s, %s, %s)", (cuenta, sal, clave))
                        n["cuentas"] += 1
                    except psycopg.errors.UniqueViolation:
                        n["omitidos"] += 1
            finally:
                s.close()
        for f in sorted((datos / "jugadores").glob("*/inventario.json")):
            dueno = f.parent.name
            try:
                items = json.loads(f.read_text(encoding="utf-8")).get("items", [])
            except (OSError, ValueError):
                print("saltado (ilegible):", f)
                continue
            for orden, it in enumerate(items):
                if not isinstance(it, dict) or not isinstance(it.get("uid"), str):
                    continue
                carga = {k: v for k, v in it.items() if k not in ("uid", "kind", "creator", "owner")}
                cur = c.execute("INSERT INTO objetos (uid, tipo, creador, propietario, datos, orden, creado) VALUES (%s, %s, %s, %s, %s, %s, %s) ON CONFLICT (uid) DO NOTHING",
                                (it["uid"], it.get("kind", "island"), it.get("creator", dueno), it.get("owner", dueno), psycopg.types.json.Jsonb(carga), orden, int(time.time())))
                n["objetos" if cur.rowcount else "omitidos"] += 1
    return n


if __name__ == "__main__":
    carpeta = Path(sys.argv[1] if len(sys.argv) > 1 else os.environ.get("AVATAR3D_DATOS") or Path(__file__).parent / "datos")
    print(importar(carpeta.resolve()))
    bd.cerrar()
