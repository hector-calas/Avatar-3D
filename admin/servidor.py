"""
Aplicación de administración (LOCAL, nunca se sube al servidor). Spec: docs/transversal/administracion.md.

Sirve una página y una API solo en 127.0.0.1. Protecciones, para que ninguna web abierta en el navegador pueda manejarla:
  · el enlace lleva un código aleatorio por arranque (`TOKEN`) que la página devuelve en la cabecera X-Token;
  · se rechazan las peticiones cuyo Host no sea 127.0.0.1/localhost con nuestro puerto (anti «DNS rebinding»);
  · las que cambian algo (POST) deben traer un Origin igual al nuestro.
Toda acción que cambia algo se anota en admin/auditoria.log (una línea JSON; sin contraseñas ni tokens).
"""
import json
import os
import re
import time
import urllib.request
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse

from . import conexion

AQUI = Path(__file__).parent
DOMINIO = os.environ.get("ADMIN_DOMINIO", "oriontales.com")
CODIGO = re.compile(r"^J-[A-Z0-9]{8}$")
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


def anotar(accion: str, codigo: str, nombre: str, detalle: str = "") -> None:
    """Auditoría local (AD1): qué se hizo, cuándo y a quién. Nunca correos ni claves."""
    linea = {"t": time.strftime("%Y-%m-%d %H:%M:%S"), "accion": accion, "codigo": codigo, "nombre": nombre, "detalle": detalle}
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
    anotar("suspender", codigo, u["nombre"])
    return {"ok": True}


@app.post("/api/cuentas/{codigo}/reactivar")
def reactivar(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if u["estado"] == "activa":
            raise HTTPException(409, "La cuenta ya está activa")
        c.execute("UPDATE cuentas SET estado = 'activa' WHERE id = %s", (u["id"],))
    anotar("reactivar", codigo, u["nombre"])
    return {"ok": True}


@app.post("/api/cuentas/{codigo}/cerrar-sesiones")
def cerrar_sesiones(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        n = c.execute("DELETE FROM sesiones WHERE cuenta = %s", (u["id"],)).rowcount
    anotar("cerrar-sesiones", codigo, u["nombre"], f"{n} sesiones")
    return {"ok": True, "cerradas": n}


@app.post("/api/cuentas/{codigo}/confirmar-correo")
def confirmar_correo(codigo: str):
    with conexion.bd() as c:
        u = _cuenta(c, codigo)
        if not u["correo"]:
            raise HTTPException(409, "La cuenta no tiene correo")
        c.execute("UPDATE cuentas SET correo_verificado = TRUE WHERE id = %s", (u["id"],))
        c.execute("DELETE FROM tokens WHERE cuenta = %s AND tipo = 'verificar'", (u["id"],))
    anotar("confirmar-correo", codigo, u["nombre"])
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
    anotar("borrar", codigo, u["nombre"], f"{n} objetos")
    return {"ok": True, "objetos": n}
