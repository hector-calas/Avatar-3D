"""
Servidor de Avatar 3D (primera pieza de la nube, objetivo 3): guarda en disco el inventario de cada jugador.

Cada jugador tiene su carpeta (los datos NO van al repositorio):
    <DATOS>/jugadores/<jugador>/inventario.json     lo que tiene ahora (hoy: las islas capturadas)
    <DATOS>/jugadores/<jugador>/capturas/           reservada: historial de capturas
    <DATOS>/jugadores/<jugador>/creaciones/         reservada: lo que el jugador crea

Cada objeto del inventario tiene un identificador propio (`uid`), el del jugador que lo crea o captura (`creator`, no cambia nunca)
y el del propietario actual (`owner`, solo lo cambiará una transacción del servidor). El cliente nunca fija quién es creador ni
propietario: el servidor lo pone al ver un `uid` nuevo y lo conserva después. El jugador sale de la sesión (cookie), nunca de la ruta:
`/api/yo/inventario`. Sin sesión solo existe «local», y únicamente con AVATAR3D_ADMIN=1 (spec: docs/transversal/inventario.md).

Arrancar (desde la carpeta del proyecto):   python -m uvicorn backend.servidor:app --host 127.0.0.1 --port 8000
Variable de entorno AVATAR3D_DATOS = carpeta de datos (por defecto backend/datos).

Cuentas (fase A0, docs/transversal/pagina_de_inicio.md): `<DATOS>/cuentas.db` (SQLite) guarda el jugador (código `J-XXXXXXXX`,
nombre, contraseña con scrypt y sal propia) y las sesiones (solo el hash del token). La sesión viaja en la cookie HttpOnly
`avatar3d_sesion` (SameSite=Lax; `Secure` si la petición llegó por HTTPS o con AVATAR3D_SECURE=1). La carpeta del jugador es el
código en minúsculas. Detrás de un proxy (nginx) arrancar con AVATAR3D_PROXY=1 para tomar la IP de X-Forwarded-For.
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import tempfile
import threading
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, Response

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

# ── cuentas ──
NOMBRE = re.compile(r"^[A-Za-z0-9_-]{3,24}$")
MIN_CLAVE, MAX_CLAVE = 8, 128
COOKIE = "avatar3d_sesion"
SESION_S = 30 * 24 * 3600
ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"        # sin 0/O/1/I/L
SCRYPT = dict(n=2 ** 14, r=8, p=1, maxmem=64 * 1024 * 1024, dklen=32)
_bd_lock = threading.Lock()
_intentos: dict = {}                                 # clave → [marcas de tiempo] (límite de ritmo en memoria)
_FALSO = (b"\0" * 16, hashlib.scrypt(b"relleno", salt=b"\0" * 16, **SCRYPT))   # para que un nombre inexistente tarde lo mismo


def _bd() -> sqlite3.Connection:
    DATOS.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DATOS / "cuentas.db", timeout=10)
    c.execute("PRAGMA journal_mode=WAL")
    c.execute("CREATE TABLE IF NOT EXISTS cuentas (codigo TEXT PRIMARY KEY, nombre TEXT NOT NULL UNIQUE COLLATE NOCASE, sal BLOB NOT NULL, clave BLOB NOT NULL, creada INTEGER NOT NULL)")
    c.execute("CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, codigo TEXT NOT NULL REFERENCES cuentas(codigo), expira INTEGER NOT NULL)")
    return c


def _ip(request: Request) -> str:
    if os.environ.get("AVATAR3D_PROXY") == "1":
        xf = request.headers.get("x-forwarded-for", "")
        if xf:
            return xf.split(",")[-1].strip()[:64]        # la última la añade nuestro proxy; las anteriores las puede inventar el cliente
    return request.client.host if request.client else "?"


def _limite(clave: str, maximo: int, ventana: int, contar: bool = True) -> bool:
    """True si aún se puede intentar. `contar`: apunta este intento."""
    ahora = time.time()
    with _bd_lock:
        marcas = [t for t in _intentos.get(clave, []) if ahora - t < ventana]
        if len(marcas) >= maximo:
            _intentos[clave] = marcas
            return False
        if contar:
            marcas.append(ahora)
        if marcas:
            _intentos[clave] = marcas
        else:
            _intentos.pop(clave, None)
        if len(_intentos) > 20000:                     # no crecer sin fin
            _intentos.clear()
    return True


def _hash(clave: str, sal: bytes) -> bytes:
    return hashlib.scrypt(clave.encode("utf-8"), salt=sal, **SCRYPT)


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def carpeta_de(codigo: str) -> str:
    return codigo.lower()


async def _credenciales(request: Request):
    if not request.headers.get("content-type", "").lower().startswith("application/json"):
        raise HTTPException(415, "Se espera JSON")
    cuerpo = await request.body()
    if len(cuerpo) > 4096:
        raise HTTPException(413, "Petición demasiado grande")
    try:
        d = json.loads(cuerpo)
    except ValueError:
        raise HTTPException(422, "JSON no válido")
    nombre, clave = (d.get("nombre"), d.get("clave")) if isinstance(d, dict) else (None, None)
    if not isinstance(nombre, str) or not NOMBRE.match(nombre) or not isinstance(clave, str) or not (MIN_CLAVE <= len(clave) <= MAX_CLAVE):
        raise HTTPException(422, "Nombre o contraseña no válidos")
    return nombre, clave


def _abrir_sesion(request: Request, response: Response, c: sqlite3.Connection, codigo: str) -> None:
    token = secrets.token_urlsafe(32)
    ahora = int(time.time())
    c.execute("DELETE FROM sesiones WHERE expira < ?", (ahora,))
    c.execute("INSERT INTO sesiones (token, codigo, expira) VALUES (?,?,?)", (_digest(token), codigo, ahora + SESION_S))
    c.commit()
    seguro = os.environ.get("AVATAR3D_SECURE") == "1" or request.headers.get("x-forwarded-proto") == "https" or request.url.scheme == "https"
    response.set_cookie(COOKIE, token, max_age=SESION_S, httponly=True, samesite="lax", secure=seguro, path="/")


def sesion(request: Request):
    """La cuenta de la cookie de sesión: {codigo, nombre} o None."""
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 80:
        return None
    c = _bd()
    try:
        f = c.execute("SELECT c.codigo, c.nombre FROM sesiones s JOIN cuentas c ON c.codigo = s.codigo WHERE s.token = ? AND s.expira > ?", (_digest(token), int(time.time()))).fetchone()
    finally:
        c.close()
    return {"codigo": f[0], "nombre": f[1]} if f else None


@app.post("/api/cuentas/registro", status_code=201)
async def registro(request: Request, response: Response):
    nombre, clave = await _credenciales(request)
    if not _limite("reg:" + _ip(request), 5, 3600):
        raise HTTPException(429, "Demasiados registros desde esta dirección")
    sal = secrets.token_bytes(16)
    h = _hash(clave, sal)
    c = _bd()
    try:
        for _ in range(8):
            codigo = "J-" + "".join(secrets.choice(ALFABETO) for _ in range(8))
            try:
                c.execute("INSERT INTO cuentas (codigo, nombre, sal, clave, creada) VALUES (?,?,?,?,?)", (codigo, nombre, sal, h, int(time.time())))
                break
            except sqlite3.IntegrityError:
                if c.execute("SELECT 1 FROM cuentas WHERE nombre = ?", (nombre,)).fetchone():
                    raise HTTPException(409, "Ese nombre ya está en uso")
        else:
            raise HTTPException(500, "No se pudo crear la cuenta")
        for sub in ("capturas", "creaciones"):
            (DATOS / "jugadores" / carpeta_de(codigo) / sub).mkdir(parents=True, exist_ok=True)
        _abrir_sesion(request, response, c, codigo)
    finally:
        c.close()
    return {"codigo": codigo, "nombre": nombre}


@app.post("/api/cuentas/entrar")
async def entrar(request: Request, response: Response):
    nombre, clave = await _credenciales(request)
    ip = _ip(request)
    kn = "ent:" + nombre.lower()
    if not (_limite("ent:" + ip, 20, 300, contar=False) and _limite(kn, 8, 300, contar=False)):
        raise HTTPException(429, "Demasiados intentos")
    c = _bd()
    try:
        f = c.execute("SELECT codigo, nombre, sal, clave FROM cuentas WHERE nombre = ?", (nombre,)).fetchone()
        sal, esperado = (f[2], f[3]) if f else _FALSO
        bien = hmac.compare_digest(_hash(clave, sal), esperado) and f is not None
        if not bien:
            _limite("ent:" + ip, 20, 300)
            _limite(kn, 8, 300)
            raise HTTPException(401, "Nombre o contraseña incorrectos")
        _intentos.pop(kn, None)
        _abrir_sesion(request, response, c, f[0])
    finally:
        c.close()
    return {"codigo": f[0], "nombre": f[1]}


@app.post("/api/cuentas/salir")
def salir(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token:
        c = _bd()
        try:
            c.execute("DELETE FROM sesiones WHERE token = ?", (_digest(token),))
            c.commit()
        finally:
            c.close()
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@app.get("/api/cuentas/yo")
def yo(request: Request):
    s = sesion(request)
    if not s:
        raise HTTPException(401, "Sin sesión")
    return s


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


def jugador_de(request: Request) -> str:
    """Carpeta del jugador de esta petición: la de su sesión; sin sesión, «local» solo si el modo administrador está abierto."""
    s = sesion(request)
    if s:
        return carpeta_de(s["codigo"])
    if os.environ.get("AVATAR3D_ADMIN") == "1":
        return "local"
    raise HTTPException(401, "Sin sesión")


@app.get("/api/yo/inventario")
def leer_inventario(request: Request):
    jugador = jugador_de(request)
    with _cierre:
        return {"items": _leer(jugador)}


@app.put("/api/yo/inventario")
async def guardar_inventario(request: Request):
    jugador = jugador_de(request)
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
