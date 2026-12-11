"""
Servidor de Avatar 3D (primera pieza de la nube, objetivo 3): guarda en disco el inventario de cada jugador.

Cada jugador tiene su carpeta (los datos NO van al repositorio):
    <DATOS>/jugadores/<jugador>/inventario.json     lo que tiene ahora (hoy: las islas capturadas)
    <DATOS>/jugadores/<jugador>/capturas/           reservada: historial de capturas
    <DATOS>/jugadores/<jugador>/creaciones/         reservada: lo que el jugador crea

Cada objeto del inventario tiene un identificador propio (`uid`), el del jugador que lo crea o captura (`creator`, no cambia nunca)
y el del propietario actual (`owner`, solo lo cambiará una transacción del servidor). El cliente nunca fija quién es creador ni
propietario: el servidor lo pone al ver un `uid` nuevo y lo conserva después. Hoy no hay cuentas: el jugador va en la ruta y la
aplicación usa «local»; cuando las haya, saldrá de la sesión y no de la ruta (spec: docs/transversal/inventario.md).

Arrancar (desde la carpeta del proyecto):   python -m uvicorn backend.servidor:app --host 127.0.0.1 --port 8000
Variable de entorno AVATAR3D_DATOS = carpeta de datos (por defecto backend/datos).
"""
import json
import os
import re
import tempfile
import threading
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request

DATOS = Path(os.environ.get("AVATAR3D_DATOS") or Path(__file__).parent / "datos").resolve()
MAX_ITEMS = 500                 # objetos por inventario
MAX_BODY = 1_000_000            # bytes por petición
JUGADOR = re.compile(r"^[a-z0-9_-]{1,32}$")
UID = re.compile(r"^[A-Za-z0-9_-]{6,40}$")
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
SHAPES = {"disc", "square"}
# límites de los parámetros de una isla (los mismos que objectTypes/floating.js)
RANGOS = {"size": (1.5, 20.0), "thick": (0.3, 2.0), "travel": (0.0, 25.0), "speed": (0.1, 3.0), "bob": (0.0, 3.0), "seed": (0, 999)}

app = FastAPI(title="Avatar 3D", docs_url=None, redoc_url=None)
_cierre = threading.Lock()


def _num(v, lo, hi, d):
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v != v:
        return d
    return max(lo, min(hi, v))


def _isla(it, jugador, conocidos):
    """Valida un objeto del inventario; lo desconocido se descarta o se corrige. `conocidos` = uid → objeto ya guardado."""
    if not isinstance(it, dict) or it.get("kind", "island") != "island" or not isinstance(it.get("uid"), str) or not UID.match(it["uid"]):
        return None
    p = it.get("params") if isinstance(it.get("params"), dict) else {}
    params = {
        "shape": p.get("shape") if p.get("shape") in SHAPES else "square",
        "moves": bool(p.get("moves", False)),
    }
    for k, (lo, hi) in RANGOS.items():
        v = _num(p.get(k), lo, hi, lo)
        params[k] = int(round(v)) if k == "seed" else round(float(v), 3)
    prev = conocidos.get(it["uid"])
    return {
        "uid": it["uid"],
        "kind": "island",
        "creator": prev["creator"] if prev else jugador,      # lo fija el servidor y no cambia
        "owner": prev["owner"] if prev else jugador,
        "params": params,
        "color": it["color"] if isinstance(it.get("color"), str) and HEX.match(it["color"]) else "#6f9a4e",
        "color2": it["color2"] if isinstance(it.get("color2"), str) and HEX.match(it["color2"]) else "#7d6e60",
    }


def _carpeta(jugador: str) -> Path:
    if not JUGADOR.match(jugador):
        raise HTTPException(400, "Jugador no válido")
    return DATOS / "jugadores" / jugador


def _leer(jugador: str) -> list:
    f = _carpeta(jugador) / "inventario.json"
    if not f.exists():
        return []
    try:
        items = json.loads(f.read_text(encoding="utf-8")).get("items", [])
    except (OSError, ValueError):
        raise HTTPException(500, "El inventario guardado está dañado")
    return items if isinstance(items, list) else []


def _escribir(jugador: str, items: list) -> None:
    d = _carpeta(jugador)
    for sub in ("capturas", "creaciones"):
        (d / sub).mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".inv_", suffix=".tmp")   # escritura atómica: o queda el archivo viejo o el nuevo entero
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump({"v": 1, "player": jugador, "items": items}, fh, ensure_ascii=False, indent=1)
        os.replace(tmp, d / "inventario.json")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


@app.get("/api/salud")
def salud():
    # admin: el modo administrador (taller sin cuenta) solo está abierto si el servidor arranca con AVATAR3D_ADMIN=1
    return {"ok": True, "admin": os.environ.get("AVATAR3D_ADMIN") == "1"}


@app.get("/api/jugadores/{jugador}/inventario")
def leer_inventario(jugador: str):
    with _cierre:
        return {"items": _leer(jugador)}


@app.put("/api/jugadores/{jugador}/inventario")
async def guardar_inventario(jugador: str, request: Request):
    cuerpo = await request.body()
    if len(cuerpo) > MAX_BODY:
        raise HTTPException(413, "Inventario demasiado grande")
    try:
        datos = json.loads(cuerpo)
    except ValueError:
        raise HTTPException(400, "JSON no válido")
    items = datos.get("items") if isinstance(datos, dict) else None
    if not isinstance(items, list) or len(items) > MAX_ITEMS:
        raise HTTPException(400, f"«items» debe ser una lista de hasta {MAX_ITEMS} objetos")
    with _cierre:
        conocidos = {q["uid"]: q for q in _leer(jugador) if isinstance(q, dict) and "uid" in q}
        vistos, limpio = set(), []
        for it in items:
            o = _isla(it, jugador, conocidos)
            if o and o["uid"] not in vistos:
                vistos.add(o["uid"])
                limpio.append(o)
        _escribir(jugador, limpio)
    return {"items": limpio}
