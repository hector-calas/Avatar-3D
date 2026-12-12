"""
Mundos guardados en la cuenta y archivos pequeños (miniaturas) — C4 de docs/transversal/cuentas_y_datos.md §4. Se registran en la aplicación con
`registrar(app, h)` (ver micuenta.py). Todo es de la sesión: el dueño sale de la cookie, nunca de la ruta.

· Un mundo es el archivo de escena (`type: 'scene'`) tal cual lo guarda la aplicación, en JSONB; el servidor comprueba su forma y su tamaño, no su
  contenido a fondo (la validación completa, `sanitizeScene`, sigue en el cliente: pendiente para el cliente ligero).
· Guardar exige la versión que se leyó (control optimista): si otra pestaña guardó antes, 409 con la versión actual y no se pisa nada.
· Las miniaturas son imágenes PNG, JPEG o WebP de hasta 512 KB, en la base por huella SHA-256 (cuota: 100 archivos y 20 MB por cuenta).
· Escribir exige el correo confirmado (la interfaz ya no deja entrar sin él; esto lo asegura el servidor).
"""
import hashlib
import json
import re
import time

from fastapi import HTTPException, Request, Response

MAX_MUNDOS = 20
MAX_MUNDO = 4_000_000
MAX_BLOB = 512 * 1024
MAX_BLOBS, MAX_BLOBS_BYTES = 100, 20 * 1024 * 1024
HUELLA = re.compile(r"^[0-9a-f]{64}$")
NOMBRE_MUNDO = re.compile(r"^[^\x00-\x1f\x7f]{1,60}$")


def tipo_imagen(b: bytes):
    """El tipo por los primeros bytes (no por lo que diga el cliente), o None si no es PNG, JPEG ni WebP."""
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if b[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        return "image/webp"
    return None


def registrar(app, h):
    bd = h.bd

    def escritor(request):
        s = h._exigir(request)
        if not s["verificado"]:
            raise HTTPException(403, "Confirma tu correo para guardar en tu cuenta")
        return s

    async def cuerpo_json(request: Request) -> dict:
        if not request.headers.get("content-type", "").lower().startswith("application/json"):
            raise HTTPException(415, "Se espera JSON")
        cuerpo = await request.body()
        if len(cuerpo) > MAX_MUNDO + 1024:
            raise HTTPException(413, "El mundo es demasiado grande")
        try:
            d = json.loads(cuerpo)
        except ValueError:
            raise HTTPException(422, "JSON no válido")
        if not isinstance(d, dict):
            raise HTTPException(422, "JSON no válido")
        return d

    def validar(d, nuevo):
        """(nombre | None, datos | None, miniatura | None, bytes) de un cuerpo de mundo; 422 con el campo que falla."""
        nombre = d.get("nombre")
        if nombre is not None or nuevo:
            if not isinstance(nombre, str) or not NOMBRE_MUNDO.match(nombre.strip() or "\n"):
                raise HTTPException(422, "nombre")
            nombre = nombre.strip()
        datos = d.get("datos")
        n = 0
        if datos is not None or nuevo:
            if not isinstance(datos, dict) or datos.get("type") != "scene" or not isinstance(datos.get("v"), int) or isinstance(datos.get("v"), bool):
                raise HTTPException(422, "datos")
            n = len(json.dumps(datos, ensure_ascii=False).encode("utf-8"))
            if n > MAX_MUNDO:
                raise HTTPException(413, "El mundo es demasiado grande")
        mini = d.get("miniatura")
        if mini is not None and not (isinstance(mini, str) and HUELLA.match(mini)):
            raise HTTPException(422, "miniatura")
        return nombre, datos, mini, n

    def miniatura_propia(c, cuenta, mini):
        if mini and not c.execute("SELECT 1 FROM blobs WHERE cuenta = %s AND huella = %s", (cuenta, mini)).fetchone():
            raise HTTPException(422, "miniatura")

    def ficha(f):
        return {"id": f[0], "nombre": f[1], "version": f[2], "bytes": f[3], "miniatura": f[4], "creado": f[5], "actualizado": f[6]}

    @app.get("/api/yo/mundos")
    def listar_mundos(request: Request):
        s = h._exigir(request)
        with bd.conexion() as c:
            filas = c.execute("SELECT id, nombre, version, bytes, miniatura, creado, actualizado FROM mundos WHERE cuenta = %s ORDER BY actualizado DESC", (s["id"],)).fetchall()
        return {"mundos": [ficha(f) for f in filas], "maximo": MAX_MUNDOS}

    @app.get("/api/yo/mundos/{mid}")
    def leer_mundo(mid: int, request: Request):
        s = h._exigir(request)
        with bd.conexion() as c:
            f = c.execute("SELECT id, nombre, version, bytes, miniatura, creado, actualizado, datos FROM mundos WHERE id = %s AND cuenta = %s", (mid, s["id"])).fetchone()
        if not f:
            raise HTTPException(404, "No existe ese mundo")
        return {**ficha(f), "datos": f[7]}

    @app.post("/api/yo/mundos", status_code=201)
    async def crear_mundo(request: Request):
        s = escritor(request)
        nombre, datos, mini, n = validar(await cuerpo_json(request), nuevo=True)
        ahora = int(time.time())
        with bd.conexion() as c:
            if c.execute("SELECT count(*) FROM mundos WHERE cuenta = %s", (s["id"],)).fetchone()[0] >= MAX_MUNDOS:
                raise HTTPException(409, "limite")
            miniatura_propia(c, s["id"], mini)
            try:
                with c.transaction():
                    mid = c.execute("INSERT INTO mundos (cuenta, nombre, datos, bytes, miniatura, creado, actualizado) VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id",
                                    (s["id"], nombre, h.psycopg.types.json.Jsonb(datos), n, mini, ahora, ahora)).fetchone()[0]
            except h.psycopg.errors.UniqueViolation:
                raise HTTPException(409, "nombre")
        return {"id": mid, "version": 1}

    @app.put("/api/yo/mundos/{mid}")
    async def guardar_mundo(mid: int, request: Request):
        s = escritor(request)
        d = await cuerpo_json(request)
        version = d.get("version")
        if not isinstance(version, int) or isinstance(version, bool):
            raise HTTPException(422, "version")
        nombre, datos, mini, n = validar(d, nuevo=False)
        with bd.conexion() as c:
            f = c.execute("SELECT version FROM mundos WHERE id = %s AND cuenta = %s FOR UPDATE", (mid, s["id"])).fetchone()
            if not f:
                raise HTTPException(404, "No existe ese mundo")
            if f[0] != version:
                raise HTTPException(409, {"conflicto": True, "actual": f[0]})      # otra pestaña guardó antes: no se pisa
            miniatura_propia(c, s["id"], mini)
            try:
                with c.transaction():
                    c.execute("UPDATE mundos SET nombre = COALESCE(%s, nombre), datos = COALESCE(%s, datos), bytes = CASE WHEN %s::int > 0 THEN %s::int ELSE bytes END, "
                              "miniatura = COALESCE(%s, miniatura), version = version + 1, actualizado = %s WHERE id = %s",
                              (nombre, h.psycopg.types.json.Jsonb(datos) if datos is not None else None, n, n, mini, int(time.time()), mid))
            except h.psycopg.errors.UniqueViolation:
                raise HTTPException(409, "nombre")
        return {"id": mid, "version": version + 1}

    @app.delete("/api/yo/mundos/{mid}")
    def borrar_mundo(mid: int, request: Request):
        s = h._exigir(request)
        with bd.conexion() as c:
            if not c.execute("DELETE FROM mundos WHERE id = %s AND cuenta = %s", (mid, s["id"])).rowcount:
                raise HTTPException(404, "No existe ese mundo")
        return {"ok": True}

    # ── archivos pequeños (miniaturas) ────────────────────────────────────────────────────────────────────────────────────────────

    @app.post("/api/yo/blobs", status_code=201)
    async def subir_blob(request: Request):
        s = escritor(request)
        cuerpo = await request.body()
        if not cuerpo or len(cuerpo) > MAX_BLOB:
            raise HTTPException(413, "La imagen debe pesar entre 1 byte y 512 KB")
        tipo = tipo_imagen(cuerpo)
        if not tipo:
            raise HTTPException(415, "Solo PNG, JPEG o WebP")
        huella = hashlib.sha256(cuerpo).hexdigest()
        with bd.conexion() as c:
            n, total = c.execute("SELECT count(*), coalesce(sum(length(datos)), 0) FROM blobs WHERE cuenta = %s", (s["id"],)).fetchone()
            ya = c.execute("SELECT 1 FROM blobs WHERE cuenta = %s AND huella = %s", (s["id"], huella)).fetchone()
            if not ya:
                if n >= MAX_BLOBS or total + len(cuerpo) > MAX_BLOBS_BYTES:
                    raise HTTPException(409, "cuota")
                c.execute("INSERT INTO blobs (cuenta, huella, tipo, datos, creado) VALUES (%s, %s, %s, %s, %s)", (s["id"], huella, tipo, cuerpo, int(time.time())))
        return {"huella": huella, "tipo": tipo}

    @app.get("/api/yo/blobs/{huella}")
    def leer_blob(huella: str, request: Request):
        s = h._exigir(request)
        if not HUELLA.match(huella):
            raise HTTPException(422, "huella")
        with bd.conexion() as c:
            f = c.execute("SELECT tipo, datos FROM blobs WHERE cuenta = %s AND huella = %s", (s["id"], huella)).fetchone()
        if not f:
            raise HTTPException(404, "No existe ese archivo")
        return Response(bytes(f[1]), media_type=f[0], headers={"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"})

    @app.delete("/api/yo/blobs/{huella}")
    def borrar_blob(huella: str, request: Request):
        s = h._exigir(request)
        if not HUELLA.match(huella):
            raise HTTPException(422, "huella")
        with bd.conexion() as c:
            if not c.execute("DELETE FROM blobs WHERE cuenta = %s AND huella = %s", (s["id"], huella)).rowcount:
                raise HTTPException(404, "No existe ese archivo")
            c.execute("UPDATE mundos SET miniatura = NULL WHERE cuenta = %s AND miniatura = %s", (s["id"], huella))
        return {"ok": True}
