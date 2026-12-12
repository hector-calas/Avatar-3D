"""
Servidor de Avatar 3D (objetivo 3, la nube): cuentas, sesiones e inventario de cada jugador, en PostgreSQL.

Todo vive en la base de datos (backend/bd.py + backend/migraciones/*.sql; spec docs/transversal/cuentas_y_datos.md): cuentas con su código
`J-XXXXXXXX`, contraseña con scrypt y sal propia, sesiones (solo el hash del token), límites de ritmo y los objetos de los jugadores.
Los archivos quedan para lo grande (miniaturas, vídeos) cuando haga falta: <DATOS>/blobs/.

Cada objeto del inventario tiene un identificador propio (`uid`), el del jugador que lo crea o captura (`creator`, no cambia nunca)
y el del propietario actual (`owner`, solo lo cambiará una transacción del servidor). El cliente nunca fija quién es creador ni
propietario: el servidor lo pone al ver un `uid` nuevo y lo conserva después. El jugador sale de la sesión (cookie), nunca de la ruta:
`/api/yo/inventario`. Sin sesión solo existe «local», y únicamente con AVATAR3D_ADMIN=1 (spec: docs/transversal/inventario.md).

Arrancar (desde la carpeta del proyecto, con una base PostgreSQL accesible en AVATAR3D_BD):
    python -m uvicorn backend.servidor:app --host 127.0.0.1 --port 8000
Variables de entorno: AVATAR3D_BD (URL de la base), AVATAR3D_DATOS (carpeta de archivos, por defecto backend/datos),
AVATAR3D_ADMIN=1 (modo administrador), AVATAR3D_PROXY=1 (detrás de nginx: la IP sale de X-Forwarded-For), AVATAR3D_SECURE=1 (cookie Secure).
La sesión viaja en la cookie HttpOnly `avatar3d_sesion` (SameSite=Lax; `Secure` si la petición llegó por HTTPS).
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import sys
import time
from pathlib import Path

import psycopg.errors
import psycopg.types.json
from fastapi import BackgroundTasks, FastAPI, HTTPException, Request, Response

try:
    from . import bd, correo as mail, mercado, micuenta, mundos
except ImportError:                                  # en el contenedor se arranca como `servidor:app`, sin paquete
    import bd
    import correo as mail
    import mercado
    import micuenta
    import mundos

DATOS = Path(os.environ.get("AVATAR3D_DATOS") or Path(__file__).parent / "datos").resolve()
MAX_ITEMS = 500                 # objetos por inventario
MAX_BODY = 1_000_000            # bytes por petición
UID = re.compile(r"^[A-Za-z0-9_-]{6,40}$")
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
SHAPES = {"disc", "square"}
# límites de los parámetros de una isla (los mismos que objectTypes/floating.js)
RANGOS = {"size": (1.5, 20.0), "thick": (0.3, 2.0), "travel": (0.0, 25.0), "speed": (0.1, 3.0), "bob": (0.0, 3.0), "seed": (0, 999)}

app = FastAPI(title="Avatar 3D", docs_url=None, redoc_url=None)


@app.on_event("startup")
def _arrancar():
    bd.iniciar()


@app.on_event("shutdown")
def _apagar():
    bd.cerrar()

# ── cuentas ──
NOMBRE = re.compile(r"^[A-Za-z0-9_-]{3,24}$")
MIN_CLAVE, MAX_CLAVE = 10, 128                 # el mínimo vale al registrarse; al entrar se aceptan las cuentas antiguas de 8
COOKIE = "avatar3d_sesion"
SESION_S = 30 * 24 * 3600
ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"        # sin 0/O/1/I/L
SCRYPT = dict(n=2 ** 14, r=8, p=1, maxmem=64 * 1024 * 1024, dklen=32)
_FALSO = (b"\0" * 16, hashlib.scrypt(b"relleno", salt=b"\0" * 16, **SCRYPT))   # para que un nombre inexistente tarde lo mismo


def _ip(request: Request) -> str:
    if os.environ.get("AVATAR3D_PROXY") == "1":
        xf = request.headers.get("x-forwarded-for", "")
        if xf:
            return xf.split(",")[-1].strip()[:64]        # la última la añade nuestro proxy; las anteriores las puede inventar el cliente
    return request.client.host if request.client else "?"


def _limite(clave: str, maximo: int, ventana: int, contar: bool = True) -> bool:
    """True si aún se puede intentar. `contar`: apunta este intento. Los intentos viven en la tabla `ritmo`."""
    ahora = time.time()
    with bd.conexion() as c:
        c.execute("DELETE FROM ritmo WHERE clave = %s AND marca < %s", (clave, ahora - ventana))
        if c.execute("SELECT count(*) FROM ritmo WHERE clave = %s", (clave,)).fetchone()[0] >= maximo:
            return False
        if contar:
            c.execute("INSERT INTO ritmo (clave, marca) VALUES (%s, %s)", (clave, ahora))
    return True


def _hash(clave: str, sal: bytes) -> bytes:
    return hashlib.scrypt(clave.encode("utf-8"), salt=sal, **SCRYPT)


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def dueno_de(codigo: str) -> str:
    """Propietario de los objetos de una cuenta: su código en minúsculas."""
    return codigo.lower()


CORREO = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,189}\.[^@\s.]{2,24}$")
COMUNES = {"password12", "password123", "contrasena1", "contrasena12", "contrasena123", "1234567890", "12345678901", "0123456789", "qwertyuiop",
           "1q2w3e4r5t", "abcdefghij", "iloveyou12", "iloveyou123", "admin12345", "qwerty12345", "avatar3d123", "oriontales"}
VERIFICAR_S = 3600                       # el enlace caduca y el correo sin confirmar se libera a la hora de reservarlo


async def _json(request: Request) -> dict:
    """El cuerpo JSON (un objeto) de una petición de cuentas: pequeño y con el tipo de contenido correcto."""
    if not request.headers.get("content-type", "").lower().startswith("application/json"):
        raise HTTPException(415, "Se espera JSON")
    cuerpo = await request.body()
    if len(cuerpo) > 4096:
        raise HTTPException(413, "Petición demasiado grande")
    try:
        d = json.loads(cuerpo)
    except ValueError:
        raise HTTPException(422, "JSON no válido")
    if not isinstance(d, dict):
        raise HTTPException(422, "JSON no válido")
    return d


def _correo_valido(v) -> str | None:
    """El correo normalizado (minúsculas, sin espacios) o None."""
    if not isinstance(v, str):
        return None
    v = v.strip().lower()
    return v if len(v) <= 254 and CORREO.match(v) else None


async def _credenciales(request: Request, registro: bool = False):
    """(usuario, clave, correo). Al registrarse: nombre, correo y contraseña válidos (el `detail` del 422 dice cuál falla: «nombre», «correo»
    o «clave»). Al entrar, `nombre` puede ser el nombre o el correo, y la contraseña no se exige larga (las cuentas antiguas tenían 8)."""
    d = await _json(request)
    usuario, clave = d.get("nombre"), d.get("clave")
    if not isinstance(clave, str) or not (1 <= len(clave) <= MAX_CLAVE):
        raise HTTPException(422, "clave")
    if registro:
        if not isinstance(usuario, str) or not NOMBRE.match(usuario):
            raise HTTPException(422, "nombre")
        correo = _correo_valido(d.get("correo"))
        if not correo:
            raise HTTPException(422, "correo")
        if len(clave) < MIN_CLAVE or clave.lower() in COMUNES or clave.lower() == usuario.lower():
            raise HTTPException(422, "clave")
        if d.get("acepto") is not True:
            raise HTTPException(422, "condiciones")          # hay que aceptar las condiciones y la política de privacidad (C5)
        return usuario, clave, correo
    if not isinstance(usuario, str) or not (NOMBRE.match(usuario) or _correo_valido(usuario)):
        raise HTTPException(422, "nombre")
    return usuario, clave, None


def _base_url(request: Request) -> str:
    """Dirección pública para los enlaces de los correos. En producción, AVATAR3D_URL (la cabecera Host la puede falsear quien llama)."""
    fija = os.environ.get("AVATAR3D_URL", "").rstrip("/")
    if fija:
        return fija
    esquema = "https" if request.headers.get("x-forwarded-proto") == "https" else request.url.scheme
    return f"{esquema}://{request.headers.get('host') or 'localhost'}"


def _liberar_correo(c, correo: str) -> None:
    """Quita el correo a las cuentas que lo reservaron y no lo confirmaron en la última hora (y borra sus enlaces pendientes). Un correo
    confirmado no se libera nunca. Así nadie puede bloquear el correo de otra persona registrándose con él."""
    ids = [f[0] for f in c.execute("UPDATE cuentas SET correo = NULL, correo_desde = NULL WHERE lower(correo) = %s AND NOT correo_verificado AND correo_desde < %s RETURNING id",
                                   (correo, int(time.time()) - VERIFICAR_S))]
    if ids:
        c.execute("DELETE FROM tokens WHERE cuenta = ANY(%s) AND tipo = 'verificar'", (ids,))


def _nuevo_token(c, cuenta: int, tipo: str, segundos: int) -> str:
    """Token de un solo uso para un enlace de correo; en la base solo queda su hash. Sustituye al anterior sin usar del mismo tipo."""
    token = secrets.token_urlsafe(32)
    ahora = int(time.time())
    c.execute("DELETE FROM tokens WHERE cuenta = %s AND tipo = %s AND NOT usado", (cuenta, tipo))
    c.execute("DELETE FROM tokens WHERE expira < %s", (ahora - 7 * 86400,))
    c.execute("INSERT INTO tokens (hash, cuenta, tipo, expira) VALUES (%s, %s, %s, %s)", (_digest(token), cuenta, tipo, ahora + segundos))
    return token


def _mensaje_verificar(base: str, nombre: str, token: str) -> tuple:
    return ("Confirma tu correo · Avatar 3D",
            f"Hola {nombre},\n\nPara confirmar tu correo abre este enlace (caduca en una hora):\n\n{base}/?verificar={token}\n\n"
            "Si no lo confirmas en una hora, tu correo quedará libre para otra persona (podrás pedir un enlace nuevo al entrar).\n"
            "Confirmarlo te permitirá crear y comerciar objetos y recuperar tu contraseña si la olvidas.\n"
            "Si no has creado tú esta cuenta, ignora este mensaje.\n")


def _abrir_sesion(request: Request, response: Response, c, cuenta: int) -> None:
    token = secrets.token_urlsafe(32)
    ahora = int(time.time())
    c.execute("DELETE FROM sesiones WHERE expira < %s", (ahora,))
    c.execute("DELETE FROM ritmo WHERE marca < %s", (ahora - 3600,))          # la ventana más larga es de una hora
    c.execute("INSERT INTO sesiones (token_hash, cuenta, expira) VALUES (%s, %s, %s)", (_digest(token), cuenta, ahora + SESION_S))
    seguro = os.environ.get("AVATAR3D_SECURE") == "1" or request.headers.get("x-forwarded-proto") == "https" or request.url.scheme == "https"
    response.set_cookie(COOKIE, token, max_age=SESION_S, httponly=True, samesite="lax", secure=seguro, path="/")


def sesion(request: Request):
    """La cuenta de la cookie de sesión: {id, codigo, nombre, correo, verificado} o None."""
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 80:
        return None
    with bd.conexion() as c:
        f = c.execute("SELECT c.id, c.codigo, c.nombre, c.correo, c.correo_verificado FROM sesiones s JOIN cuentas c ON c.id = s.cuenta "
                      "WHERE s.token_hash = %s AND s.expira > %s AND c.estado = 'activa'", (_digest(token), int(time.time()))).fetchone()
    return {"id": f[0], "codigo": f[1], "nombre": f[2], "correo": f[3], "verificado": f[4]} if f else None


def _publica(s: dict) -> dict:
    """Lo que el cliente puede ver de su propia cuenta."""
    return {"codigo": s["codigo"], "nombre": s["nombre"], "correo": s["correo"], "verificado": s["verificado"]}


def _exigir(request: Request) -> dict:
    s = sesion(request)
    if not s:
        raise HTTPException(401, "Sin sesión")
    return s


@app.post("/api/cuentas/registro", status_code=201)
async def registro(request: Request, response: Response, tareas: BackgroundTasks):
    nombre, clave, correo = await _credenciales(request, registro=True)
    if not _limite("reg:" + _ip(request), 5, 3600):
        raise HTTPException(429, "Demasiados registros desde esta dirección")
    sal = secrets.token_bytes(16)
    h = _hash(clave, sal)
    with bd.conexion() as c:
        _liberar_correo(c, correo)
        for _ in range(8):
            codigo = "J-" + "".join(secrets.choice(ALFABETO) for _ in range(8))
            try:
                with c.transaction():
                    ahora = int(time.time())
                    cuenta = c.execute("INSERT INTO cuentas (codigo, nombre, correo, correo_desde, creada, condiciones_version, condiciones_en) VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id", (codigo, nombre, correo, ahora, ahora, micuenta.CONDICIONES, ahora)).fetchone()[0]
                    c.execute("INSERT INTO credenciales (cuenta, sal, clave) VALUES (%s, %s, %s)", (cuenta, sal, h))
                break
            except psycopg.errors.UniqueViolation as e:
                if e.diag.constraint_name in ("cuentas_nombre", "cuentas_correo"):
                    raise HTTPException(409, "nombre" if e.diag.constraint_name == "cuentas_nombre" else "correo")
        else:
            raise HTTPException(500, "No se pudo crear la cuenta")
        token = _nuevo_token(c, cuenta, "verificar", VERIFICAR_S)
        _abrir_sesion(request, response, c, cuenta)
    tareas.add_task(mail.enviar, correo, *_mensaje_verificar(_base_url(request), nombre, token))
    return {"codigo": codigo, "nombre": nombre, "correo": correo, "verificado": False}


@app.post("/api/cuentas/entrar")
async def entrar(request: Request, response: Response):
    usuario, clave, _ = await _credenciales(request)
    ip = _ip(request)
    kn = "ent:" + usuario.lower()
    if not (_limite("ent:" + ip, 20, 300, contar=False) and _limite(kn, 8, 300, contar=False)):
        raise HTTPException(429, "Demasiados intentos")
    with bd.conexion() as c:
        f = c.execute("SELECT c.id, c.codigo, c.nombre, k.sal, k.clave, c.correo, c.correo_verificado FROM cuentas c JOIN credenciales k ON k.cuenta = c.id "
                      "WHERE (lower(c.nombre) = lower(%s) OR lower(c.correo) = lower(%s)) AND c.estado = 'activa'", (usuario, usuario)).fetchone()
        sal, esperado = (bytes(f[3]), bytes(f[4])) if f else _FALSO
        bien = hmac.compare_digest(_hash(clave, sal), esperado) and f is not None
        if not bien:
            _limite("ent:" + ip, 20, 300)
            _limite(kn, 8, 300)
            raise HTTPException(401, "Nombre o contraseña incorrectos")
        c.execute("DELETE FROM ritmo WHERE clave = %s", (kn,))
        _abrir_sesion(request, response, c, f[0])
    return {"codigo": f[1], "nombre": f[2], "correo": f[5], "verificado": f[6]}


@app.post("/api/cuentas/salir")
def salir(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token:
        with bd.conexion() as c:
            c.execute("DELETE FROM sesiones WHERE token_hash = %s", (_digest(token),))
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@app.get("/api/cuentas/yo")
def yo(request: Request):
    s = _exigir(request)
    with bd.conexion() as c:      # `clave`: si la cuenta tiene contraseña (las de Google puro no); la interfaz decide qué pedir al cambiarla o borrarla
        tiene = c.execute("SELECT 1 FROM credenciales WHERE cuenta = %s", (s["id"],)).fetchone() is not None
    return {**_publica(s), "clave": tiene}


@app.post("/api/cuentas/verificar")
async def verificar(request: Request):
    """Confirma el correo con el token del enlace. No exige sesión (el enlace puede abrirse en otro navegador). Cada token vale una vez."""
    token = (await _json(request)).get("token")
    if not isinstance(token, str) or not (20 <= len(token) <= 80):
        raise HTTPException(422, "token")
    if not _limite("ver:" + _ip(request), 30, 600):
        raise HTTPException(429, "Demasiados intentos")
    with bd.conexion() as c:
        f = c.execute("UPDATE tokens SET usado = TRUE WHERE hash = %s AND tipo = 'verificar' AND NOT usado AND expira > %s RETURNING cuenta",
                      (_digest(token), int(time.time()))).fetchone()
        if not f:
            raise HTTPException(400, "El enlace no es válido o ha caducado")
        g = c.execute("UPDATE cuentas SET correo_verificado = TRUE WHERE id = %s AND correo IS NOT NULL RETURNING nombre", (f[0],)).fetchone()
        if not g:
            raise HTTPException(400, "El enlace no es válido o ha caducado")
    return {"ok": True, "nombre": g[0]}


@app.post("/api/cuentas/reenviar")
def reenviar(request: Request, tareas: BackgroundTasks):
    """Vuelve a enviar el enlace de confirmación a la cuenta de la sesión (hasta 3 por hora)."""
    s = _exigir(request)
    if s["verificado"]:
        return {"ok": True, "ya": True}
    if not s["correo"]:
        raise HTTPException(409, "sin correo")
    if not _limite("rev:" + s["codigo"], 3, 3600):
        raise HTTPException(429, "Demasiados envíos")
    with bd.conexion() as c:
        token = _nuevo_token(c, s["id"], "verificar", VERIFICAR_S)
    tareas.add_task(mail.enviar, s["correo"], *_mensaje_verificar(_base_url(request), s["nombre"], token))
    return {"ok": True}


@app.post("/api/cuentas/correo")
async def poner_correo(request: Request, tareas: BackgroundTasks):
    """Pone el correo de la cuenta de la sesión y envía el enlace de confirmación: lo usan las cuentas sin correo y quien se equivocó al
    escribirlo en el registro (mientras NO esté confirmado se puede sustituir; el enlace anterior deja de valer). Con el correo ya
    confirmado no se cambia aquí (cambiarlo exigirá la contraseña: fase C5)."""
    s = _exigir(request)
    correo = _correo_valido((await _json(request)).get("correo"))
    if not correo:
        raise HTTPException(422, "correo")
    if s["correo"] and s["verificado"]:
        raise HTTPException(409, "ya")
    if not _limite("cor:" + s["codigo"], 5, 3600):
        raise HTTPException(429, "Demasiados intentos")
    with bd.conexion() as c:
        _liberar_correo(c, correo)
        try:
            with c.transaction():
                c.execute("UPDATE cuentas SET correo = %s, correo_desde = %s, correo_verificado = FALSE WHERE id = %s", (correo, int(time.time()), s["id"]))
        except psycopg.errors.UniqueViolation:
            raise HTTPException(409, "correo")
        token = _nuevo_token(c, s["id"], "verificar", VERIFICAR_S)
    tareas.add_task(mail.enviar, correo, *_mensaje_verificar(_base_url(request), s["nombre"], token))
    return {"ok": True, "correo": correo}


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


def _leer_version() -> str:
    """«fecha commit[+]» que escribe deploy/preparar.ps1 en el archivo VERSION de la imagen; sin él (desarrollo) «desarrollo»."""
    try:
        return (Path(__file__).parent / "VERSION").read_text(encoding="utf-8").strip() or "desarrollo"
    except OSError:
        return "desarrollo"


VERSION = _leer_version()


@app.get("/api/salud")
def salud():
    # admin: el modo administrador (taller sin cuenta) solo está abierto si el servidor arranca con AVATAR3D_ADMIN=1
    return {"ok": True, "admin": os.environ.get("AVATAR3D_ADMIN") == "1", "version": VERSION, "google": micuenta.CLIENT_ID or None}


def jugador_de(request: Request) -> str:
    """Propietario de los objetos de esta petición: el de su sesión; sin sesión, «local» solo si el modo administrador está abierto."""
    s = sesion(request)
    if s:
        return dueno_de(s["codigo"])
    if os.environ.get("AVATAR3D_ADMIN") == "1":
        return "local"
    raise HTTPException(401, "Sin sesión")


def _objeto(uid: str, tipo: str, creador: str, propietario: str, datos: dict) -> dict:
    return {"uid": uid, "kind": tipo, "creator": creador, "owner": propietario, **datos}


@app.get("/api/yo/inventario")
def leer_inventario(request: Request):
    jugador = jugador_de(request)
    with bd.conexion() as c:
        filas = c.execute("SELECT uid, tipo, creador, propietario, datos FROM objetos WHERE propietario = %s ORDER BY orden, creado, uid", (jugador,)).fetchall()
    return {"items": [_objeto(*f) for f in filas]}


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
    uids = [it["uid"] for it in items if isinstance(it, dict) and isinstance(it.get("uid"), str)][:MAX_ITEMS]
    ahora = int(time.time())
    with bd.conexion() as c:
        c.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (jugador,))        # un jugador a la vez: la lista se sustituye entera
        existentes = {f[0]: (f[1], f[2]) for f in c.execute("SELECT uid, creador, propietario FROM objetos WHERE uid = ANY(%s)", (uids,))}
        conocidos = {u: {"creator": cr, "owner": ow} for u, (cr, ow) in existentes.items() if ow == jugador}
        vistos, limpio = set(), []
        for it in items:
            o = _isla(it, jugador, conocidos)
            if not o or o["uid"] in vistos:
                continue
            if o["uid"] in existentes and existentes[o["uid"]][1] != jugador:
                continue                                      # ese uid ya es de otro jugador: no se puede reclamar
            vistos.add(o["uid"])
            limpio.append(o)
        c.execute("DELETE FROM objetos WHERE propietario = %s AND uid <> ALL(%s)", (jugador, [o["uid"] for o in limpio]))
        for n, o in enumerate(limpio):
            carga = {k: v for k, v in o.items() if k not in ("uid", "kind", "creator", "owner")}
            c.execute("INSERT INTO objetos (uid, tipo, creador, propietario, datos, orden, creado) VALUES (%s, %s, %s, %s, %s, %s, %s) "
                      "ON CONFLICT (uid) DO UPDATE SET datos = EXCLUDED.datos, orden = EXCLUDED.orden WHERE objetos.propietario = EXCLUDED.propietario",
                      (o["uid"], o["kind"], o["creator"], o["owner"], psycopg.types.json.Jsonb(carga), n, ahora))
    return {"items": limpio}


# rutas de las demás fases de cuentas (recuperar contraseña, Google, gestión de la cuenta) y de mundos y archivos: comparten estos ayudantes
micuenta.registrar(app, sys.modules[__name__])
mundos.registrar(app, sys.modules[__name__])
mercado.registrar(app, sys.modules[__name__])
