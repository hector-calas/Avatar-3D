"""
Cuentas, segunda parte (C2, C3 y C5 de docs/transversal/cuentas_y_datos.md): recuperar la contraseña, entrar con Google y la gestión de la
propia cuenta (cambiar contraseña y correo, descargar los datos, borrar la cuenta). Las rutas se registran en la aplicación con
`registrar(app, h)`, donde `h` es el módulo del servidor (`servidor.py`): así comparten ayudantes sin importarse en círculo.
"""
import json
import os
import re
import secrets
import time

from fastapi import BackgroundTasks, HTTPException, Request, Response
from fastapi.responses import JSONResponse

CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "").strip()       # sin él, entrar con Google queda desactivado (no es un secreto)
CONDICIONES = "2026-12-12"                                      # versión vigente de las condiciones y la privacidad (deploy/legal/)
RECUPERAR_S = 3600
NOMBRE = re.compile(r"^[A-Za-z0-9_-]{3,24}$")


def verificar_google(credential: str) -> dict:
    """Valida el ID token de Google (firma, caducidad y `aud` = nuestro Client ID) y devuelve sus datos. Lanza ValueError si no vale.
    Es lo único que habla con Google; las pruebas lo sustituyen."""
    from google.auth.transport import requests as greq
    from google.oauth2 import id_token
    return id_token.verify_oauth2_token(credential, greq.Request(), CLIENT_ID)


def registrar(app, h):
    bd, mail = h.bd, h.mail

    def clave_valida(clave, nombre):
        return isinstance(clave, str) and h.MIN_CLAVE <= len(clave) <= h.MAX_CLAVE and clave.lower() not in h.COMUNES and clave.lower() != nombre.lower()

    def poner_clave(c, cuenta, clave):
        sal = secrets.token_bytes(16)
        c.execute("INSERT INTO credenciales (cuenta, sal, clave) VALUES (%s, %s, %s) ON CONFLICT (cuenta) DO UPDATE SET sal = EXCLUDED.sal, clave = EXCLUDED.clave",
                  (cuenta, sal, h._hash(clave, sal)))

    def comprobar_clave(c, cuenta, clave):
        """True si `clave` es la contraseña de la cuenta (tarda lo mismo si la cuenta no tiene)."""
        f = c.execute("SELECT sal, clave FROM credenciales WHERE cuenta = %s", (cuenta,)).fetchone()
        sal, esperado = (bytes(f[0]), bytes(f[1])) if f else h._FALSO
        return h.hmac.compare_digest(h._hash(clave, sal), esperado) and f is not None

    # ── C2 · recuperar la contraseña ──────────────────────────────────────────────────────────────────────────────────────────────

    @app.post("/api/cuentas/olvide")
    async def olvide(request: Request, tareas: BackgroundTasks):
        """Responde SIEMPRE lo mismo (exista o no el correo) para no revelar quién está registrado. Solo se envía enlace si el correo es de una
        cuenta activa y está confirmado. Límites por dirección IP y por correo."""
        correo = h._correo_valido((await h._json(request)).get("correo"))
        if not correo:
            raise HTTPException(422, "correo")
        if not (h._limite("olv:" + h._ip(request), 10, 3600) and h._limite("olc:" + correo, 3, 3600)):
            raise HTTPException(429, "Demasiados intentos")
        with bd.conexion() as c:
            f = c.execute("SELECT id, nombre FROM cuentas WHERE lower(correo) = %s AND correo_verificado AND estado = 'activa'", (correo,)).fetchone()
            if f:
                token = h._nuevo_token(c, f[0], "recuperar", RECUPERAR_S)
                tareas.add_task(mail.enviar, correo, "Restablece tu contraseña · Avatar 3D",
                                f"Hola {f[1]},\n\nPara elegir una contraseña nueva abre este enlace (caduca en una hora y vale una sola vez):\n\n"
                                f"{h._base_url(request)}/?restablecer={token}\n\nSi no lo has pedido tú, ignora este mensaje: tu contraseña no cambia.\n")
        return {"ok": True}

    @app.post("/api/cuentas/restablecer")
    async def restablecer(request: Request, tareas: BackgroundTasks):
        d = await h._json(request)
        token, clave = d.get("token"), d.get("clave")
        if not isinstance(token, str) or not (20 <= len(token) <= 80):
            raise HTTPException(422, "token")
        if not h._limite("res:" + h._ip(request), 10, 600):
            raise HTTPException(429, "Demasiados intentos")
        with bd.conexion() as c:
            f = c.execute("SELECT t.cuenta, k.nombre, k.correo FROM tokens t JOIN cuentas k ON k.id = t.cuenta "
                          "WHERE t.hash = %s AND t.tipo = 'recuperar' AND NOT t.usado AND t.expira > %s AND k.estado = 'activa'",
                          (h._digest(token), int(time.time()))).fetchone()
            if not f:
                raise HTTPException(400, "El enlace no es válido o ha caducado")
            if not clave_valida(clave, f[1]):
                raise HTTPException(422, "clave")                       # el enlace NO se gasta: puede elegir otra
            c.execute("UPDATE tokens SET usado = TRUE WHERE hash = %s", (h._digest(token),))
            poner_clave(c, f[0], clave)
            c.execute("DELETE FROM sesiones WHERE cuenta = %s", (f[0],))      # quien tuviera la contraseña vieja (o una sesión robada) queda fuera
            c.execute("DELETE FROM ritmo WHERE clave = %s", ("ent:" + f[1].lower(),))
        if f[2]:
            tareas.add_task(mail.enviar, f[2], "Tu contraseña se ha cambiado · Avatar 3D",
                            f"Hola {f[1]},\n\nTu contraseña acaba de cambiar y se han cerrado todas tus sesiones. Si no has sido tú, responde a este correo o pide "
                            "otro enlace de recuperación cuanto antes.\n")
        return {"ok": True}

    # ── C3 · entrar con Google ────────────────────────────────────────────────────────────────────────────────────────────────────

    @app.post("/api/cuentas/google")
    async def google(request: Request, response: Response):
        """Recibe el ID token de Google Identity Services. Si el `sub` ya está vinculado, entra; si el correo (verificado por Google) es de una
        cuenta confirmada, la vincula; si no, crea una cuenta (y antes pide el nombre público y la aceptación de las condiciones: responde
        {falta: 'nombre'} para que el cliente vuelva a enviar el mismo token con ellos)."""
        if not CLIENT_ID:
            raise HTTPException(503, "Entrar con Google no está activado en este servidor")
        d = await h._json(request)
        cred, nombre = d.get("credential"), d.get("nombre")
        if not isinstance(cred, str) or not (20 <= len(cred) <= 3000):
            raise HTTPException(422, "credential")
        if not h._limite("goo:" + h._ip(request), 20, 600):
            raise HTTPException(429, "Demasiados intentos")
        try:
            info = verificar_google(cred)
        except Exception:
            raise HTTPException(401, "Google no ha validado el inicio de sesión")
        sub, correo = info.get("sub"), h._correo_valido(info.get("email"))
        if not isinstance(sub, str) or not sub or not correo or info.get("email_verified") is not True:
            raise HTTPException(401, "Google no ha confirmado el correo")
        with bd.conexion() as c:
            f = c.execute("SELECT c.id, c.codigo, c.nombre, c.correo, c.correo_verificado FROM identidades i JOIN cuentas c ON c.id = i.cuenta "
                          "WHERE i.proveedor = 'google' AND i.sub = %s AND c.estado = 'activa'", (sub,)).fetchone()
            if not f:
                g = c.execute("SELECT id, codigo, nombre, correo, correo_verificado, estado FROM cuentas WHERE lower(correo) = %s", (correo,)).fetchone()
                if g and g[5] != "activa":
                    raise HTTPException(403, "Cuenta suspendida")
                if g and g[4]:
                    c.execute("INSERT INTO identidades (cuenta, proveedor, sub, correo) VALUES (%s, 'google', %s, %s)", (g[0], sub, correo))
                    f = g[:5]
                else:
                    if g:       # otra persona reservó ese correo sin confirmarlo; Google prueba que el correo es de quien entra: se le quita la reserva
                        c.execute("UPDATE cuentas SET correo = NULL, correo_desde = NULL WHERE id = %s", (g[0],))
                        c.execute("DELETE FROM tokens WHERE cuenta = %s AND tipo = 'verificar'", (g[0],))
                    if not (isinstance(nombre, str) and d.get("acepto") is True):
                        return {"falta": "nombre", "correo": correo}
                    if not NOMBRE.match(nombre):
                        raise HTTPException(422, "nombre")
                    cuenta = codigo = None
                    for _ in range(8):
                        codigo = "J-" + "".join(secrets.choice(h.ALFABETO) for _ in range(8))
                        try:
                            with c.transaction():
                                ahora = int(time.time())
                                cuenta = c.execute("INSERT INTO cuentas (codigo, nombre, correo, correo_verificado, correo_desde, creada, condiciones_version, condiciones_en) "
                                                   "VALUES (%s, %s, %s, TRUE, %s, %s, %s, %s) RETURNING id", (codigo, nombre, correo, ahora, ahora, CONDICIONES, ahora)).fetchone()[0]
                                c.execute("INSERT INTO identidades (cuenta, proveedor, sub, correo) VALUES (%s, 'google', %s, %s)", (cuenta, sub, correo))
                            break
                        except h.psycopg.errors.UniqueViolation as e:
                            if e.diag.constraint_name == "cuentas_nombre":
                                raise HTTPException(409, "nombre")
                            if e.diag.constraint_name == "cuentas_correo":
                                raise HTTPException(409, "correo")
                    else:
                        raise HTTPException(500, "No se pudo crear la cuenta")
                    f = (cuenta, codigo, nombre, correo, True)
            h._abrir_sesion(request, response, c, f[0])
        return {"codigo": f[1], "nombre": f[2], "correo": f[3], "verificado": f[4]}

    # ── C5 · gestionar la propia cuenta ───────────────────────────────────────────────────────────────────────────────────────────

    @app.post("/api/cuentas/cambiar-clave")
    async def cambiar_clave(request: Request, tareas: BackgroundTasks):
        s = h._exigir(request)
        d = await h._json(request)
        if not isinstance(d.get("actual"), str) or not clave_valida(d.get("nueva"), s["nombre"]):
            raise HTTPException(422, "clave")
        if not h._limite("cc:" + s["codigo"], 5, 600):
            raise HTTPException(429, "Demasiados intentos")
        token = request.cookies.get(h.COOKIE)
        with bd.conexion() as c:
            if not comprobar_clave(c, s["id"], d["actual"]):
                raise HTTPException(401, "La contraseña actual no es correcta")
            poner_clave(c, s["id"], d["nueva"])
            c.execute("DELETE FROM sesiones WHERE cuenta = %s AND token_hash <> %s", (s["id"], h._digest(token or "")))   # las demás sesiones se cierran
        if s["correo"]:
            tareas.add_task(mail.enviar, s["correo"], "Tu contraseña se ha cambiado · Avatar 3D",
                            f"Hola {s['nombre']},\n\nTu contraseña acaba de cambiar desde tu cuenta. Si no has sido tú, recupérala desde la página de inicio.\n")
        return {"ok": True}

    @app.post("/api/cuentas/cambiar-correo")
    async def cambiar_correo(request: Request, tareas: BackgroundTasks):
        """Cambia el correo (exige la contraseña). El nuevo queda sin confirmar y hay que confirmarlo para volver a entrar: se envía el enlace
        al nuevo y un aviso al anterior."""
        s = h._exigir(request)
        d = await h._json(request)
        correo = h._correo_valido(d.get("correo"))
        if not correo or not isinstance(d.get("clave"), str):
            raise HTTPException(422, "correo")
        if not h._limite("ccm:" + s["codigo"], 5, 3600):
            raise HTTPException(429, "Demasiados intentos")
        with bd.conexion() as c:
            if not comprobar_clave(c, s["id"], d["clave"]):
                raise HTTPException(401, "La contraseña no es correcta")
            if correo == (s["correo"] or "").lower():
                raise HTTPException(409, "mismo")
            h._liberar_correo(c, correo)
            try:
                with c.transaction():
                    c.execute("UPDATE cuentas SET correo = %s, correo_desde = %s, correo_verificado = FALSE WHERE id = %s", (correo, int(time.time()), s["id"]))
            except h.psycopg.errors.UniqueViolation:
                raise HTTPException(409, "correo")
            token = h._nuevo_token(c, s["id"], "verificar", h.VERIFICAR_S)
        tareas.add_task(mail.enviar, correo, *h._mensaje_verificar(h._base_url(request), s["nombre"], token))
        if s["correo"]:
            tareas.add_task(mail.enviar, s["correo"], "Tu correo ha cambiado · Avatar 3D",
                            f"Hola {s['nombre']},\n\nEl correo de tu cuenta ha cambiado a otra dirección. Si no has sido tú, contacta con nosotros en {os.environ.get('CORREO_DE', 'admin@oriontales.com')}.\n")
        return {"ok": True, "correo": correo}

    @app.get("/api/cuentas/exportar")
    def exportar(request: Request):
        """Todo lo que el servidor guarda de la cuenta, en un JSON descargable (derecho de acceso y portabilidad). Sin contraseña, sin tokens."""
        s = h._exigir(request)
        if not h._limite("exp:" + s["codigo"], 5, 3600):
            raise HTTPException(429, "Demasiadas descargas")
        with bd.conexion() as c:
            f = c.execute("SELECT codigo, nombre, correo, correo_verificado, creada, estado, condiciones_version, condiciones_en FROM cuentas WHERE id = %s", (s["id"],)).fetchone()
            ident = c.execute("SELECT proveedor, correo FROM identidades WHERE cuenta = %s", (s["id"],)).fetchall()
            objs = c.execute("SELECT uid, tipo, creador, datos, creado FROM objetos WHERE propietario = %s ORDER BY orden", (h.dueno_de(s["codigo"]),)).fetchall()
            mundos = c.execute("SELECT nombre, datos, version, creado, actualizado FROM mundos WHERE cuenta = %s ORDER BY id", (s["id"],)).fetchall()
            blobs = c.execute("SELECT huella, tipo, length(datos), creado FROM blobs WHERE cuenta = %s", (s["id"],)).fetchall()
        datos = {"v": 1, "exportado": int(time.time()),
                 "cuenta": {"codigo": f[0], "nombre": f[1], "correo": f[2], "correo_confirmado": f[3], "creada": f[4], "estado": f[5],
                            "condiciones_aceptadas": f[6], "condiciones_aceptadas_en": f[7]},
                 "identidades": [{"proveedor": i[0], "correo": i[1]} for i in ident],
                 "objetos": [{"uid": o[0], "tipo": o[1], "creador": o[2], "datos": o[3], "creado": o[4]} for o in objs],
                 "mundos": [{"nombre": m[0], "datos": m[1], "version": m[2], "creado": m[3], "actualizado": m[4]} for m in mundos],
                 "archivos": [{"huella": b[0], "tipo": b[1], "bytes": b[2], "creado": b[3]} for b in blobs]}
        return JSONResponse(datos, headers={"Content-Disposition": f'attachment; filename="avatar3d_{f[0]}.json"', "Cache-Control": "no-store"})

    @app.post("/api/cuentas/borrar")
    async def borrar_cuenta(request: Request, response: Response, tareas: BackgroundTasks):
        """Borra la cuenta y todo lo suyo, para siempre. Con contraseña, la pide; sin ella (cuenta solo de Google), hay que escribir el nombre.
        Lo que ya es de otro jugador (objetos que creó y vendió) se queda, con el creador anonimizado."""
        s = h._exigir(request)
        d = await h._json(request)
        if not h._limite("del:" + s["codigo"], 5, 3600):
            raise HTTPException(429, "Demasiados intentos")
        dueno = h.dueno_de(s["codigo"])
        with bd.conexion() as c:
            tiene = c.execute("SELECT 1 FROM credenciales WHERE cuenta = %s", (s["id"],)).fetchone()
            if tiene:
                if not isinstance(d.get("clave"), str) or not comprobar_clave(c, s["id"], d["clave"]):
                    raise HTTPException(401, "La contraseña no es correcta")
            elif d.get("nombre") != s["nombre"]:
                raise HTTPException(422, "nombre")
            c.execute("DELETE FROM objetos WHERE propietario = %s", (dueno,))
            c.execute("UPDATE objetos SET creador = 'borrado' WHERE creador = %s", (dueno,))
            c.execute("DELETE FROM cuentas WHERE id = %s", (s["id"],))        # cascada: contraseña, identidades, sesiones, tokens, mundos y archivos
        response.delete_cookie(h.COOKIE, path="/")
        if s["correo"]:
            tareas.add_task(mail.enviar, s["correo"], "Tu cuenta se ha eliminado · Avatar 3D",
                            f"Hola {s['nombre']},\n\nTu cuenta y todos sus datos se han eliminado. Si no has sido tú, contacta con nosotros en {os.environ.get('CORREO_DE', 'admin@oriontales.com')}.\n")
        return {"ok": True}
