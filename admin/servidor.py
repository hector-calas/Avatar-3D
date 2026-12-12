"""
Aplicación de administración (LOCAL, nunca se sube al servidor). Spec: docs/transversal/administracion.md.

Sirve una página y una API solo en 127.0.0.1. Protecciones, para que ninguna web abierta en el navegador pueda manejarla:
  · el enlace lleva un código aleatorio por arranque (`TOKEN`) que la página devuelve en la cabecera X-Token;
  · se rechazan las peticiones cuyo Host no sea 127.0.0.1/localhost con nuestro puerto (anti «DNS rebinding»);
  · las que cambian algo (POST) deben traer un Origin igual al nuestro.
Toda acción que cambia algo se anota en la tabla `auditoria` de la base (migración 004 del servidor), en la misma transacción que el cambio;
si esa tabla aún no existe en el VPS, se anota en admin/auditoria.log (una línea JSON). Sin contraseñas ni tokens.
"""
import json
import os
import re
import subprocess
import threading
import time
import urllib.request
from pathlib import Path

import psycopg.errors
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse

from . import conexion
from backend import catalogo, mercado

AQUI = Path(__file__).parent
DOMINIO = os.environ.get("ADMIN_DOMINIO", "oriontales.com")
CODIGO = re.compile(r"^J-[A-Z0-9]{8}$")
UID = re.compile(r"^[A-Za-z0-9_-]{6,40}$")
ACTOR = os.environ.get("USERNAME") or os.environ.get("USER") or "admin"
CATALOGO = Path(os.environ.get("ADMIN_CATALOGO") or AQUI.parent / "catalogo")   # adonde baja AD5 lo de la nube (el de siempre; las pruebas usan otra)
COPIAS = AQUI.parent / "copias"           # la misma carpeta (fuera del repositorio) que deploy\copia.ps1
ESTADOS = ("activa", "suspendida")
LIMITE = 200

TOKEN = ""      # los fija __main__.py (o las pruebas) antes de servir
PUERTO = 0
PRUEBAS = os.environ.get("ADMIN_PRUEBAS") == "1"   # solo admin/probar.py: acepta el Host y el Origin del cliente de pruebas

app = FastAPI(title="Administración Avatar 3D", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def protecciones(request: Request, call_next):
    host = request.headers.get("host", "")
    if host not in (f"127.0.0.1:{PUERTO}", f"localhost:{PUERTO}") and not (PRUEBAS and host == "testserver"):
        return JSONResponse({"detail": "Host no permitido"}, status_code=403)
    if request.url.path.startswith("/api/"):
        if not TOKEN or request.headers.get("x-token") != TOKEN:
            return JSONResponse({"detail": "Falta el código de esta sesión: abre el enlace que imprime la aplicación"}, status_code=403)
        if request.method != "GET":
            origen = request.headers.get("origin")
            if origen not in (f"http://127.0.0.1:{PUERTO}", f"http://localhost:{PUERTO}") and not (PRUEBAS and origen == "http://testserver"):
                return JSONResponse({"detail": "Origen no permitido"}, status_code=403)
    return await call_next(request)


def anotar(c, accion: str, codigo: str, nombre: str, detalle: str = "") -> None:
    """Auditoría (AD3): quién, cuándo, qué y a quién; nunca correos ni claves. Va en la misma transacción que el cambio (un punto de
    guardado evita que la falta de la tabla, antes de publicar la migración 004, deshaga la acción); sin tabla, a un archivo local."""
    try:
        with c.transaction():
            c.execute("INSERT INTO auditoria (t, actor, accion, codigo, nombre, detalle) VALUES (%s, %s, %s, %s, %s, %s)",
                      (int(time.time()), ACTOR, accion, codigo, nombre, detalle))
    except psycopg.errors.UndefinedTable:
        linea = {"t": time.strftime("%Y-%m-%d %H:%M:%S"), "actor": ACTOR, "accion": accion, "codigo": codigo, "nombre": nombre, "detalle": detalle}
        with open(AQUI / "auditoria.log", "a", encoding="utf-8") as f:
            f.write(json.dumps(linea, ensure_ascii=False) + "\n")


@app.get("/", response_class=HTMLResponse)
def pagina(request: Request, t: str = ""):
    if not TOKEN or t != TOKEN:
        return HTMLResponse("Abre el enlace completo que imprime la aplicación (lleva un código).", status_code=403)
    return HTMLResponse((AQUI / "index.html").read_text(encoding="utf-8").replace("__TOKEN__", TOKEN))


def _version_servidor():
    try:
        with urllib.request.urlopen(f"https://{DOMINIO}/api/salud", timeout=8) as r:
            return json.load(r)
    except Exception:
        return None


@app.get("/api/estado")
def estado():
    with conexion.bd() as c:
        f = c.execute("SELECT (SELECT count(*) FROM cuentas), (SELECT count(*) FROM cuentas WHERE correo_verificado), "
                      "(SELECT count(*) FROM cuentas WHERE estado <> 'activa'), (SELECT count(*) FROM objetos), "
                      "(SELECT count(*) FROM sesiones WHERE expira > %s), pg_size_pretty(pg_database_size(current_database()))",
                      (int(time.time()),)).fetchone()
    salud = _version_servidor()
    return {"cuentas": f[0], "confirmadas": f[1], "suspendidas": f[2], "objetos": f[3], "sesiones": f[4], "bd_tamano": f[5],
            "dominio": DOMINIO, "servidor": (salud or {}).get("version", "sin dato" if salud else None), "servidor_responde": salud is not None}


@app.get("/api/cuentas")
def cuentas(q: str = ""):
    q = q.strip()[:60]
    patron = "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    with conexion.bd() as c:
        filas = c.execute(
            "SELECT c.codigo, c.nombre, c.correo, c.correo_verificado, c.creada, c.estado, "
            "(SELECT count(*) FROM objetos o WHERE o.propietario = lower(c.codigo)), "
            "(SELECT count(*) FROM sesiones s WHERE s.cuenta = c.id AND s.expira > %s) "
            "FROM cuentas c WHERE %s = '' OR c.nombre ILIKE %s OR c.correo ILIKE %s OR c.codigo ILIKE %s ORDER BY c.creada DESC LIMIT %s",
            (int(time.time()), q, patron, patron, patron, LIMITE)).fetchall()
    return {"cuentas": [{"codigo": f[0], "nombre": f[1], "correo": f[2], "confirmado": f[3], "creada": f[4], "estado": f[5],
                         "objetos": f[6], "sesiones": f[7]} for f in filas], "limite": LIMITE}


def _cuenta(c, codigo: str):
    if not CODIGO.match(codigo):
        raise HTTPException(422, "Código de cuenta no válido")
    f = c.execute("SELECT id, nombre, estado, correo FROM cuentas WHERE codigo = %s FOR UPDATE", (codigo,)).fetchone()
    if not f:
        raise HTTPException(404, "No existe esa cuenta")
    return {"id": f[0], "nombre": f[1], "estado": f[2], "correo": f[3]}


@app.post("/api/cuentas/{codigo}/suspender")
def suspender(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if u["estado"] != "activa":
            raise HTTPException(409, "La cuenta ya está suspendida")
        c.execute("UPDATE cuentas SET estado = 'suspendida' WHERE id = %s", (u["id"],))
        c.execute("DELETE FROM sesiones WHERE cuenta = %s", (u["id"],))     # sale al momento (y no podrá entrar)
        anotar(c, "suspender", codigo, u["nombre"])
    return {"ok": True}


@app.post("/api/cuentas/{codigo}/reactivar")
def reactivar(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if u["estado"] == "activa":
            raise HTTPException(409, "La cuenta ya está activa")
        c.execute("UPDATE cuentas SET estado = 'activa' WHERE id = %s", (u["id"],))
        anotar(c, "reactivar", codigo, u["nombre"])
    return {"ok": True}


@app.post("/api/cuentas/{codigo}/cerrar-sesiones")
def cerrar_sesiones(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        n = c.execute("DELETE FROM sesiones WHERE cuenta = %s", (u["id"],)).rowcount
        anotar(c, "cerrar-sesiones", codigo, u["nombre"], f"{n} sesiones")
    return {"ok": True, "cerradas": n}


@app.post("/api/cuentas/{codigo}/confirmar-correo")
def confirmar_correo(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if not u["correo"]:
            raise HTTPException(409, "La cuenta no tiene correo")
        c.execute("UPDATE cuentas SET correo_verificado = TRUE WHERE id = %s", (u["id"],))
        c.execute("DELETE FROM tokens WHERE cuenta = %s AND tipo = 'verificar'", (u["id"],))
        anotar(c, "confirmar-correo", codigo, u["nombre"])
    return {"ok": True}


@app.post("/api/cuentas/{codigo}/borrar")
async def borrar(codigo: str, request: Request):
    """Definitivo y en dos pasos: la cuenta debe estar suspendida y hay que escribir su nombre exacto. Borra también sus objetos
    (`objetos.propietario` es texto, no una clave foránea) y, en cascada, su clave, sesiones, tokens e identidades."""
    try:
        cuerpo = await request.json()
    except Exception:
        cuerpo = {}
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if u["estado"] == "activa":
            raise HTTPException(409, "Suspende la cuenta antes de borrarla")
        if not isinstance(cuerpo, dict) or cuerpo.get("nombre") != u["nombre"]:
            raise HTTPException(422, "El nombre escrito no coincide")
        n = c.execute("DELETE FROM objetos WHERE propietario = lower(%s)", (codigo,)).rowcount
        c.execute("DELETE FROM cuentas WHERE id = %s", (u["id"],))
        anotar(c, "borrar", codigo, u["nombre"], f"{n} objetos")
    return {"ok": True, "objetos": n}


# ── AD2 · objetos de un jugador ──────────────────────────────────────────────────────────────────────────────────────────────────

@app.get("/api/cuentas/{codigo}/objetos")
def objetos(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        filas = c.execute("SELECT uid, tipo, creador, datos, creado FROM objetos WHERE propietario = lower(%s) ORDER BY orden, creado", (codigo,)).fetchall()
    return {"nombre": u["nombre"], "objetos": [{"uid": f[0], "tipo": f[1], "creador": f[2], "datos": json.dumps(f[3], ensure_ascii=False)[:300], "creado": f[4]}
                                               for f in filas]}


@app.post("/api/cuentas/{codigo}/objetos/{uid}/borrar")
def borrar_objeto(codigo: str, uid: str):
    if not UID.match(uid):
        raise HTTPException(422, "uid no válido")
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if not c.execute("DELETE FROM objetos WHERE uid = %s AND propietario = lower(%s)", (uid, codigo)).rowcount:
            raise HTTPException(404, "Ese objeto no es de esa cuenta")
        anotar(c, "borrar-objeto", codigo, u["nombre"], uid)
    return {"ok": True}


# ── AD5 · creaciones: bajar a este PC lo que hay en la nube ───────────────────────────────────────────────────────────────────────

@app.get("/api/modelos")
def modelos(q: str = "", tipo: str = "", estado: str = ""):
    """Los modelos de la base (los de catálogo y los borradores de los jugadores), con su autor y cuántos ejemplares hay. Sin contenido."""
    if tipo and tipo not in mercado.PROPIOS or estado not in ("", "borrador", "publicado", "retirado"):
        raise HTTPException(422, "filtro no válido")
    q = q.strip()[:60]
    patron = "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    with conexion.bd() as c:
        filas = c.execute(
            "SELECT m.id, m.tipo, m.nombre, m.version, m.estado, m.autor, COALESCE(a.nombre, m.autor), m.publicado, "
            "(SELECT count(*) FROM ejemplares e WHERE e.modelo = m.id), pg_column_size(m.datos) "
            "FROM modelos m LEFT JOIN cuentas a ON lower(a.codigo) = m.autor "
            "WHERE (%s = '' OR m.tipo = %s) AND (%s = '' OR m.estado = %s) AND (%s = '' OR m.nombre ILIKE %s OR m.id ILIKE %s OR a.nombre ILIKE %s) "
            "ORDER BY m.publicado DESC LIMIT %s", (tipo, tipo, estado, estado, q, patron, patron, patron, LIMITE * 2)).fetchall()
    return {"modelos": [{"id": f[0], "tipo": f[1], "nombre": f[2], "version": f[3], "estado": f[4], "autor": f[5], "autor_nombre": f[6],
                         "t": f[7], "ejemplares": f[8], "bytes": f[9]} for f in filas], "limite": LIMITE * 2}


@app.post("/api/modelos/bajar")
async def bajar_modelos(request: Request):
    """Escribe en `catalogo/` de este PC los modelos pedidos (`{ids: [...]}`) como .json + ficha, con su mismo código. No toca la base."""
    ids = (await request.json()).get("ids")
    if not isinstance(ids, list) or not ids or len(ids) > 500 or not all(isinstance(i, str) and mercado.CODIGO.match(i) for i in ids):
        raise HTTPException(422, "Faltan los códigos de los modelos")
    hechos, no = [], []
    with conexion.bd() as c:
        for i in ids:
            ms = catalogo.modelos_de(c, modelo=i, estados=("borrador", "publicado", "retirado"))
            if not ms:
                no.append(i); continue
            hechos += catalogo.escribir_modelos(ms, CATALOGO)
        anotar(c, "bajar-modelos", "-", "-", f"{len(hechos)} archivos a catalogo/")
    return {"archivos": hechos, "carpeta": str(CATALOGO), "no_encontrados": no}


# ── AD2 · sistema ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

def _copias():
    COPIAS.mkdir(exist_ok=True)
    return sorted(COPIAS.glob("avatar3d_*.sql.gz"), key=lambda f: f.stat().st_mtime, reverse=True)


def _info_copia(f):
    return {"archivo": f.name, "kb": round(f.stat().st_size / 1024, 1), "t": int(f.stat().st_mtime)}


@app.get("/api/sistema")
def sistema():
    with conexion.bd() as c:
        pg = c.execute("SHOW server_version").fetchone()[0]
        conex = c.execute("SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()").fetchone()[0]
        tablas = c.execute("SELECT relname, n_live_tup, pg_size_pretty(pg_total_relation_size(relid)) FROM pg_stat_user_tables ORDER BY pg_total_relation_size(relid) DESC").fetchall()
        migs = [f[0] for f in c.execute("SELECT version FROM migraciones ORDER BY version")]
        tiene_aud = c.execute("SELECT to_regclass('auditoria') IS NOT NULL").fetchone()[0]
    copias = _copias()
    return {"postgres": pg, "conexiones": conex, "tablas": [{"nombre": t[0], "filas": t[1], "tamano": t[2]} for t in tablas], "migraciones": migs,
            "auditoria_en_bd": tiene_aud, "ultima_copia": _info_copia(copias[0]) if copias else None, "copias": len(copias)}


# El correo se prueba DENTRO del contenedor de la API (allí está smtp.env), con el mismo diagnóstico que deploy\correo.ps1. El guion va por stdin.
GUION_CORREO = (
    "import os, sys, correo\n"
    "a = os.environ.get('SMTP_USUARIO') or os.environ.get('CORREO_DE') or ''\n"
    "r = correo.diagnosticar(a) if a else ['configuración: sin SMTP_USUARIO ni CORREO_DE', 'RESULTADO: FALLO']\n"
    "print(chr(10).join(r))\n"
)


@app.post("/api/sistema/probar-correo")
def probar_correo():
    codigo, salida = conexion.ssh_texto("docker exec -i avatar3d-api python -", entrada=GUION_CORREO, timeout=90)
    lineas = [l for l in salida.splitlines() if l.strip()]
    ok = codigo == 0 and bool(lineas) and lineas[-1] == "RESULTADO: OK"
    return {"ok": ok, "informe": lineas or ["Sin respuesta del servidor"], "codigo": codigo}


@app.post("/api/sistema/copia")
def copia():
    """pg_dump comprimido del contenedor, a copias\\avatar3d_AAAAMMDD_HHMMSS.sql.gz. Se escribe en un archivo `.parcial` y solo pasa a su nombre
    si sale bien: una copia que falla nunca pisa ni borra una buena."""
    COPIAS.mkdir(exist_ok=True)
    base = f"avatar3d_{time.strftime('%Y%m%d_%H%M%S')}"
    parcial = COPIAS / (base + ".parcial")
    cod = conexion.ssh_a_archivo("docker exec avatar3d-db pg_dump -U avatar3d --clean --if-exists avatar3d | gzip -9", parcial, timeout=600)
    kb = parcial.stat().st_size / 1024 if parcial.exists() else 0
    if cod != 0 or kb < 0.2:
        parcial.unlink(missing_ok=True)
        raise HTTPException(502, f"Falló la copia (código {cod}, {kb:.1f} KB): ¿está el contenedor avatar3d-db en marcha y la contraseña SSH escrita en la ventana?")
    destino, n = COPIAS / (base + ".sql.gz"), 1
    while destino.exists():
        n += 1
        destino = COPIAS / f"{base}_{n}.sql.gz"
    parcial.rename(destino)
    return {"ok": True, **_info_copia(destino)}


# ── AD3 · auditoría y estadísticas ───────────────────────────────────────────────────────────────────────────────────────────────

@app.get("/api/auditoria")
def auditoria(limite: int = 200):
    limite = max(1, min(limite, 1000))
    with conexion.bd() as c:
        if not c.execute("SELECT to_regclass('auditoria') IS NOT NULL").fetchone()[0]:
            arch = AQUI / "auditoria.log"
            lineas = arch.read_text(encoding="utf-8").splitlines()[-limite:] if arch.exists() else []
            return {"en_bd": False, "filas": [], "archivo": [json.loads(l) for l in lineas if l.strip()][::-1]}
        filas = c.execute("SELECT t, actor, accion, codigo, nombre, detalle FROM auditoria ORDER BY id DESC LIMIT %s", (limite,)).fetchall()
    return {"en_bd": True, "filas": [{"t": f[0], "actor": f[1], "accion": f[2], "codigo": f[3], "nombre": f[4], "detalle": f[5]} for f in filas], "archivo": []}


@app.get("/api/estadisticas")
def estadisticas():
    ahora = int(time.time())
    with conexion.bd() as c:
        altas = dict(c.execute("SELECT to_char(to_timestamp(creada) AT TIME ZONE 'UTC', 'YYYY-MM-DD'), count(*) FROM cuentas WHERE creada > %s GROUP BY 1",
                               (ahora - 30 * 86400,)).fetchall())
        f = c.execute("SELECT count(*), count(*) FILTER (WHERE correo_verificado), count(*) FILTER (WHERE correo IS NOT NULL AND NOT correo_verificado), "
                      "count(*) FILTER (WHERE correo IS NULL), count(*) FILTER (WHERE correo IS NOT NULL AND NOT correo_verificado AND correo_desde < %s), "
                      "count(*) FILTER (WHERE estado <> 'activa') FROM cuentas", (ahora - 3600,)).fetchone()
        activos = c.execute("SELECT count(DISTINCT cuenta) FROM sesiones WHERE expira > %s", (ahora,)).fetchone()[0]
        tipos = c.execute("SELECT tipo, count(*) FROM objetos GROUP BY tipo ORDER BY 2 DESC").fetchall()
        con_objetos = c.execute("SELECT count(DISTINCT propietario) FROM objetos").fetchone()[0]
    dias = []
    for i in range(29, -1, -1):
        d = time.strftime("%Y-%m-%d", time.gmtime(ahora - i * 86400))
        dias.append({"dia": d, "altas": altas.get(d, 0)})
    return {"altas_por_dia": dias, "cuentas": f[0], "confirmadas": f[1], "sin_confirmar": f[2], "sin_correo": f[3], "reserva_vencida": f[4], "suspendidas": f[5],
            "con_sesion": activos, "con_objetos": con_objetos, "objetos_por_tipo": [{"tipo": t[0], "n": t[1]} for t in tipos]}


# ── AD4 · publicar una versión ───────────────────────────────────────────────────────────────────────────────────────────────────
# Lanza deploy\publicar.ps1 (compila, sube, recrea los contenedores y verifica) y enseña su salida. Las contraseñas SSH, si no hay clave,
# se piden en la ventana de la aplicación (el script hereda la consola), igual que en las demás acciones.
REPO = AQUI.parent
PUBLICAR = REPO / "deploy" / "publicar.ps1"
_pub = {"proc": None, "lineas": [], "estado": None, "inicio": None, "commit": ""}    # estado: None | corriendo | ok | fallo | cancelado
_pub_lock = threading.Lock()


def _git(*args) -> str | None:
    try:
        r = subprocess.run(["git", *args], cwd=REPO, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, encoding="utf-8", errors="replace", timeout=20)
        return r.stdout.strip() if r.returncode == 0 else None
    except Exception:
        return None


def _comando_publicar(probar_cuenta: bool) -> list:
    extra = " -ProbarCuenta" if probar_cuenta else ""
    return ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command",
            f"[Console]::OutputEncoding = [Text.Encoding]::UTF8; & '{PUBLICAR}'{extra}; exit $LASTEXITCODE"]


@app.get("/api/publicar")
def publicar_estado():
    commit = _git("rev-parse", "--short", "HEAD")
    sucios = [l for l in (_git("status", "--porcelain") or "").splitlines() if l.strip()]
    salud = _version_servidor()
    ver = (salud or {}).get("version")
    srv = ver.split()[-1].rstrip("+") if isinstance(ver, str) and ver.split() else None
    pendientes = None
    if srv and re.fullmatch(r"[0-9a-f]{7,40}", srv) and _git("cat-file", "-e", srv + "^{commit}") is not None:
        n = _git("rev-list", "--count", f"{srv}..HEAD")
        pendientes = int(n) if n and n.isdigit() else None
    return {"commit": commit, "rama": _git("rev-parse", "--abbrev-ref", "HEAD"), "mensaje": _git("log", "-1", "--format=%s"),
            "sin_commit": len(sucios), "servidor": ver, "servidor_commit": srv, "servidor_responde": salud is not None,
            "al_dia": bool(srv and commit and srv == commit and not sucios), "pendientes": pendientes, "corriendo": _pub["estado"] == "corriendo"}


def _leer(proc):
    for linea in proc.stdout:
        with _pub_lock:
            _pub["lineas"].append(linea.rstrip("\r\n"))
    proc.wait()
    with _pub_lock:
        if _pub["estado"] == "corriendo":
            _pub["estado"] = "ok" if proc.returncode == 0 else "fallo"
    try:
        with conexion.bd() as c:
            anotar(c, "publicar-fin", "-", "-", f"{_pub['estado']} (código {proc.returncode}) · commit {_pub['commit']}")
    except Exception:
        pass


@app.post("/api/publicar")
async def publicar(request: Request):
    """Cuerpo: { probar_cuenta?: bool, forzar?: bool }. Sin `forzar` no publica con cambios sin commitear (el commit que se ve en Ajustes
    no describiría el código real)."""
    try:
        d = await request.json()
    except Exception:
        d = {}
    with _pub_lock:
        if _pub["estado"] == "corriendo":
            raise HTTPException(409, "Ya hay una publicación en marcha")
        sucios = [l for l in (_git("status", "--porcelain") or "").splitlines() if l.strip()]
        if sucios and not d.get("forzar"):
            raise HTTPException(409, f"Hay {len(sucios)} archivos sin commitear: haz commit primero (o marca «publicar igualmente»)")
        commit = _git("rev-parse", "--short", "HEAD") or "?"
        try:
            proc = subprocess.Popen(_comando_publicar(bool(d.get("probar_cuenta"))), cwd=REPO, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                    text=True, encoding="utf-8", errors="replace")
        except OSError as e:
            raise HTTPException(500, f"No se pudo lanzar PowerShell: {e}")
        _pub.update(proc=proc, lineas=[], estado="corriendo", inicio=int(time.time()), commit=commit + ("+" if sucios else ""))
    with conexion.bd() as c:
        anotar(c, "publicar", "-", "-", f"commit {_pub['commit']}" + (" · con cambios sin commitear" if sucios else ""))
    threading.Thread(target=_leer, args=(proc,), daemon=True).start()
    return {"ok": True, "commit": _pub["commit"]}


@app.get("/api/publicar/salida")
def publicar_salida(desde: int = 0):
    with _pub_lock:
        return {"lineas": _pub["lineas"][max(desde, 0):], "n": len(_pub["lineas"]), "estado": _pub["estado"], "commit": _pub["commit"], "inicio": _pub["inicio"]}


@app.post("/api/publicar/cancelar")
def publicar_cancelar():
    with _pub_lock:
        p = _pub["proc"]
        if _pub["estado"] != "corriendo" or p is None:
            raise HTTPException(409, "No hay ninguna publicación en marcha")
        _pub["estado"] = "cancelado"
    subprocess.run(["taskkill", "/F", "/T", "/PID", str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return {"ok": True}
