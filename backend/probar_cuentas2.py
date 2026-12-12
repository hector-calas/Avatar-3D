"""
Pruebas de C2 a C5 contra una PostgreSQL real: recuperar la contraseña, entrar con Google (con la verificación de Google sustituida), mundos y archivos,
y la gestión de la cuenta (cambiar contraseña y correo, descargar los datos, borrar la cuenta).

    $env:AVATAR3D_BD = "postgresql://avatar3d:prueba@127.0.0.1:55432/avatar3d"
    python backend/probar_cuentas2.py
"""
import hashlib
import os
import secrets
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.pop("AVATAR3D_ADMIN", None)
os.environ["AVATAR3D_CORREO"] = "memoria"
from fastapi.testclient import TestClient  # noqa: E402

from backend import bd, correo, micuenta, servidor  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
fallos = []
URL = "https://testserver"


def ok(cond, msg):
    print(("  ok  " if cond else "  FALLO  ") + msg)
    if not cond:
        fallos.append(msg)


def limpiar_ritmo():
    with bd.conexion() as c:
        c.execute("DELETE FROM ritmo")


def cliente():
    return TestClient(servidor.app, base_url=URL)


def token_de(texto, clave):
    return texto.split(clave)[1].split()[0]


def crear(nombre, clave="clave-larga-1", confirmar=True):
    """Registra una cuenta (con la aceptación) y, si se pide, confirma su correo con el enlace que 'llega'. Devuelve (cliente con sesión, correo)."""
    cl, mail = cliente(), f"{nombre}@ejemplo.com"
    r = cl.post("/api/cuentas/registro", json={"nombre": nombre, "correo": mail, "clave": clave, "acepto": True})
    assert r.status_code == 201, r.text
    if confirmar:
        tok = token_de([m for m in correo.ENVIADOS if m["a"] == mail][-1]["texto"], "/?verificar=")
        assert cliente().post("/api/cuentas/verificar", json={"token": tok}).status_code == 200
    return cl, mail


def ultimo(a, asunto):
    ms = [m for m in correo.ENVIADOS if m["a"] == a and asunto in m["asunto"]]
    return ms[-1] if ms else None


def fila(sql, *p):
    with bd.conexion() as c:
        return c.execute(sql, p).fetchone()


PNG = b"\x89PNG\r\n\x1a\n" + b"\0" * 64
ESCENA = {"v": 1, "type": "scene", "name": "x", "objects": []}

limpiar_ritmo()
pre = "k" + secrets.token_hex(3)
try:
    with cliente() as _arranque:                              # arranca el servidor (migraciones)
        pass

    print("registro con condiciones (C5)")
    ok(cliente().post("/api/cuentas/registro", json={"nombre": pre + "_n", "correo": f"{pre}n@ejemplo.com", "clave": "clave-larga-1"}).json().get("detail") == "condiciones", "sin aceptar las condiciones → 422 «condiciones»")
    cs, ms = crear(pre + "_s")
    f = fila("SELECT condiciones_version, condiciones_en FROM cuentas WHERE nombre = %s", pre + "_s")
    ok(f[0] == micuenta.CONDICIONES and abs(f[1] - time.time()) < 120, "se guarda qué versión aceptó y cuándo")
    ok(cliente().get("/api/salud").json()["google"] is None, "/api/salud: Google desactivado sin Client ID")

    print("recuperar la contraseña (C2)")
    limpiar_ritmo()
    n0 = len(correo.ENVIADOS)
    ok(cliente().post("/api/cuentas/olvide", json={"correo": "nadie@ejemplo.com"}).json() == {"ok": True}, "correo desconocido → misma respuesta")
    ok(len(correo.ENVIADOS) == n0, "…y no se envía nada")
    cu, mu = crear(pre + "_u", confirmar=False)
    n0 = len(correo.ENVIADOS)
    ok(cliente().post("/api/cuentas/olvide", json={"correo": mu}).json() == {"ok": True} and len(correo.ENVIADOS) == n0, "correo sin confirmar → misma respuesta y no se envía (no hay camino que salte la verificación)")
    ok(cliente().post("/api/cuentas/olvide", json={"correo": "mal"}).status_code == 422, "correo mal escrito → 422")
    n0 = len(correo.ENVIADOS)
    ok(cliente().post("/api/cuentas/olvide", json={"correo": ms.upper()}).json() == {"ok": True} and len(correo.ENVIADOS) == n0 + 1, "correo confirmado (sin distinguir mayúsculas) → llega el enlace")
    m = ultimo(ms, "Restablece")
    tok = token_de(m["texto"], "/?restablecer=")
    c2 = cliente()
    ok(c2.post("/api/cuentas/entrar", json={"nombre": pre + "_s", "clave": "clave-larga-1"}).status_code == 200, "entra con la contraseña vieja")
    ok(cliente().post("/api/cuentas/restablecer", json={"token": tok, "clave": "corta"}).status_code == 422, "contraseña corta → 422")
    ok(cliente().post("/api/cuentas/restablecer", json={"token": tok, "clave": "password123"}).status_code == 422, "contraseña común → 422")
    ok(cliente().post("/api/cuentas/restablecer", json={"token": "x" * 30, "clave": "clave-nueva-22"}).status_code == 400, "token inventado → 400")
    n0 = len(correo.ENVIADOS)
    ok(cliente().post("/api/cuentas/restablecer", json={"token": tok, "clave": "clave-nueva-22"}).status_code == 200, "con el enlace sin gastar tras un rechazo, la contraseña nueva vale")
    ok(cliente().post("/api/cuentas/restablecer", json={"token": tok, "clave": "otra-clave-333"}).status_code == 400, "el enlace solo vale una vez")
    ok(cs.get("/api/cuentas/yo").status_code == 401 and c2.get("/api/cuentas/yo").status_code == 401, "las sesiones abiertas se cierran todas")
    ok(cliente().post("/api/cuentas/entrar", json={"nombre": pre + "_s", "clave": "clave-larga-1"}).status_code == 401, "la contraseña vieja ya no entra")
    ok(cliente().post("/api/cuentas/entrar", json={"nombre": pre + "_s", "clave": "clave-nueva-22"}).status_code == 200, "la nueva entra")
    ok(ultimo(ms, "contraseña se ha cambiado") is not None and len(correo.ENVIADOS) == n0 + 1, "llega el aviso «tu contraseña se ha cambiado»")
    # caducado
    cliente().post("/api/cuentas/olvide", json={"correo": ms}); tok2 = token_de(ultimo(ms, "Restablece")["texto"], "/?restablecer=")
    with bd.conexion() as c:
        c.execute("UPDATE tokens SET expira = %s WHERE tipo = 'recuperar'", (int(time.time()) - 5,))
    ok(cliente().post("/api/cuentas/restablecer", json={"token": tok2, "clave": "clave-nueva-33"}).status_code == 400, "un enlace caducado no vale")
    limpiar_ritmo()
    for _ in range(3):
        cliente().post("/api/cuentas/olvide", json={"correo": ms})
    ok(cliente().post("/api/cuentas/olvide", json={"correo": ms}).status_code == 429, "más de 3 peticiones por correo y hora → 429")
    cs = cliente(); cs.post("/api/cuentas/entrar", json={"nombre": pre + "_s", "clave": "clave-nueva-22"})

    print("entrar con Google (C3)")
    limpiar_ritmo()
    ok(cliente().post("/api/cuentas/google", json={"credential": "x" * 40}).status_code == 503, "sin Client ID → 503")
    micuenta.CLIENT_ID = "cliente-de-prueba"
    ok(cliente().get("/api/salud").json()["google"] == "cliente-de-prueba", "/api/salud publica el Client ID (no es secreto)")
    info = {}
    def falso(cred):
        if cred.startswith("mala"):
            raise ValueError("firma")
        return dict(info)
    micuenta.verificar_google = falso
    G = lambda cl, cred="buena" + "x" * 30, **kw: cl.post("/api/cuentas/google", json={"credential": cred, **kw})
    ok(G(cliente(), "mala" + "x" * 30).status_code == 401, "un token que Google no valida → 401")
    info.update(sub="g-1", email=f"{pre}g@ejemplo.com", email_verified=False)
    ok(G(cliente()).status_code == 401, "email_verified falso → 401")
    info.update(email_verified=True)
    cg = cliente()
    r = G(cg)
    ok(r.status_code == 200 and r.json() == {"falta": "nombre", "correo": f"{pre}g@ejemplo.com"}, "cuenta nueva: pide el nombre y no crea nada todavía")
    ok(fila("SELECT count(*) FROM cuentas WHERE correo = %s", f"{pre}g@ejemplo.com")[0] == 0, "…(no hay cuenta aún)")
    ok(G(cg, nombre=pre + "_g").json().get("falta") == "nombre", "sin aceptar las condiciones sigue pidiendo")
    ok(G(cg, nombre="a b", acepto=True).status_code == 422, "nombre no válido → 422")
    r = G(cg, nombre=pre + "_g", acepto=True)
    ok(r.status_code == 200 and r.json()["verificado"] is True and r.json()["nombre"] == pre + "_g", "con nombre y aceptación: crea la cuenta, con el correo ya confirmado")
    ok(cg.get("/api/cuentas/yo").json()["verificado"] is True, "y deja la sesión abierta")
    cod_g = r.json()["codigo"]
    ok(G(cliente()).json()["codigo"] == cod_g, "la segunda vez entra directamente por el `sub`")
    ok(cliente().post("/api/cuentas/entrar", json={"nombre": pre + "_g", "clave": "lo-que-sea-1"}).status_code == 401, "una cuenta solo de Google no entra con contraseña")
    ok(fila("SELECT count(*) FROM credenciales k JOIN cuentas c ON c.id = k.cuenta WHERE c.codigo = %s", cod_g)[0] == 0, "…porque no tiene contraseña")
    # vincula con una cuenta confirmada que ya existe
    info.update(sub="g-2", email=ms)
    r = G(cliente())
    ok(r.status_code == 200 and r.json()["nombre"] == pre + "_s", "el correo coincide con una cuenta confirmada → se vincula, no se crea otra")
    ok(fila("SELECT count(*) FROM identidades WHERE sub = 'g-2'")[0] == 1, "…y queda la identidad")
    ok(G(cliente()).json()["nombre"] == pre + "_s", "y la próxima vez entra por el `sub`")
    # el correo estaba reservado sin confirmar por otra persona
    info.update(sub="g-3", email=mu)
    r = G(cliente(), nombre=pre + "_g3", acepto=True)
    ok(r.status_code == 200 and fila("SELECT correo FROM cuentas WHERE nombre = %s", pre + "_u")[0] is None, "un correo reservado sin confirmar pierde la reserva ante quien Google prueba que es su dueño")
    r2 = G(cliente()); ok(r2.json()["nombre"] == pre + "_g3", "…y quien entra con Google la tiene")
    info.update(sub="g-4", email=f"{pre}g4@ejemplo.com")
    ok(G(cliente(), nombre=pre + "_g", acepto=True).status_code == 409, "nombre ya cogido → 409")
    with bd.conexion() as c:
        c.execute("UPDATE cuentas SET estado = 'suspendida' WHERE codigo = %s", (cod_g,))
    info.update(sub="g-1", email=f"{pre}g@ejemplo.com")
    ok(G(cliente()).status_code == 403, "una cuenta suspendida no entra con Google (403)")
    with bd.conexion() as c:
        c.execute("UPDATE cuentas SET estado = 'activa' WHERE codigo = %s", (cod_g,))
    # recuperar la contraseña añade una a la cuenta de Google
    limpiar_ritmo()
    cliente().post("/api/cuentas/olvide", json={"correo": f"{pre}g@ejemplo.com"})
    tg = token_de(ultimo(f"{pre}g@ejemplo.com", "Restablece")["texto"], "/?restablecer=")
    ok(cliente().post("/api/cuentas/restablecer", json={"token": tg, "clave": "clave-google-99"}).status_code == 200, "una cuenta de Google puede añadir contraseña con el enlace de recuperación")
    ok(cliente().post("/api/cuentas/entrar", json={"nombre": pre + "_g", "clave": "clave-google-99"}).status_code == 200, "…y entrar con ella")

    print("mundos (C4)")
    limpiar_ritmo()
    cm, mm = crear(pre + "_m")
    co, mo = crear(pre + "_o")
    ok(cm.get("/api/yo/mundos").json()["mundos"] == [], "al principio, sin mundos")
    r = cm.post("/api/yo/mundos", json={"nombre": "Mi isla", "datos": ESCENA})
    ok(r.status_code == 201 and r.json()["version"] == 1, "guardar un mundo nuevo")
    mid = r.json()["id"]
    ok(cm.post("/api/yo/mundos", json={"nombre": "mi ISLA", "datos": ESCENA}).json().get("detail") == "nombre", "mismo nombre (sin distinguir mayúsculas) → 409")
    ok(cm.post("/api/yo/mundos", json={"nombre": "", "datos": ESCENA}).status_code == 422, "nombre vacío → 422")
    ok(cm.post("/api/yo/mundos", json={"nombre": "x", "datos": {"type": "avatar", "v": 1}}).status_code == 422, "datos que no son una escena → 422")
    ok(cm.post("/api/yo/mundos", json={"nombre": "x", "datos": {**ESCENA, "pesado": "z" * 4_100_000}}).status_code == 413, "demasiado grande → 413")
    l = cm.get("/api/yo/mundos").json()
    ok(len(l["mundos"]) == 1 and l["mundos"][0]["nombre"] == "Mi isla" and "datos" not in l["mundos"][0], "la lista trae fichas, sin los datos")
    ok(cm.get(f"/api/yo/mundos/{mid}").json()["datos"] == ESCENA, "se lee tal cual se guardó")
    ok(co.get(f"/api/yo/mundos/{mid}").status_code == 404 and co.get("/api/yo/mundos").json()["mundos"] == [], "otro jugador no lo ve")
    ok(co.put(f"/api/yo/mundos/{mid}", json={"datos": ESCENA, "version": 1}).status_code == 404 and co.delete(f"/api/yo/mundos/{mid}").status_code == 404, "ni lo cambia ni lo borra")
    nueva = {**ESCENA, "name": "cambiada"}
    ok(cm.put(f"/api/yo/mundos/{mid}", json={"datos": nueva, "version": 1}).json()["version"] == 2, "guardar con la versión leída sube la versión")
    r = cm.put(f"/api/yo/mundos/{mid}", json={"datos": ESCENA, "version": 1})
    ok(r.status_code == 409 and r.json()["detail"]["conflicto"] and r.json()["detail"]["actual"] == 2, "guardar con una versión vieja → 409 con la actual (no se pisa)")
    ok(cm.get(f"/api/yo/mundos/{mid}").json()["datos"]["name"] == "cambiada", "…y el mundo sigue con lo último guardado")
    ok(cm.put(f"/api/yo/mundos/{mid}", json={"datos": ESCENA}).status_code == 422, "sin versión → 422")
    ok(cm.put(f"/api/yo/mundos/{mid}", json={"nombre": "Otro nombre", "version": 2}).json()["version"] == 3 and cm.get(f"/api/yo/mundos/{mid}").json()["nombre"] == "Otro nombre", "renombrar sin tocar los datos")
    cu2, _ = crear(pre + "_sinconf", confirmar=False)
    ok(cu2.post("/api/yo/mundos", json={"nombre": "x", "datos": ESCENA}).status_code == 403, "sin el correo confirmado no se guarda (403)")
    ok(cliente().get("/api/yo/mundos").status_code == 401, "sin sesión → 401")
    for i in range(19):
        cm.post("/api/yo/mundos", json={"nombre": f"m{i}", "datos": ESCENA})
    ok(cm.post("/api/yo/mundos", json={"nombre": "uno más", "datos": ESCENA}).json().get("detail") == "limite", "más de 20 mundos → 409 «limite»")
    ok(cm.delete(f"/api/yo/mundos/{mid}").status_code == 200 and cm.get(f"/api/yo/mundos/{mid}").status_code == 404, "borrar un mundo")

    print("archivos (C4)")
    r = cm.post("/api/yo/blobs", content=PNG, headers={"Content-Type": "image/png"})
    hu = hashlib.sha256(PNG).hexdigest()
    ok(r.status_code == 201 and r.json()["huella"] == hu and r.json()["tipo"] == "image/png", "subir una imagen: la huella es el SHA-256 del contenido")
    ok(cm.post("/api/yo/blobs", content=PNG).status_code == 201, "subir la misma otra vez no duplica")
    ok(fila("SELECT count(*) FROM blobs b JOIN cuentas c ON c.id = b.cuenta WHERE c.nombre = %s", pre + "_m")[0] == 1, "…(una sola fila)")
    ok(cm.post("/api/yo/blobs", content=b"<script>alert(1)</script>", headers={"Content-Type": "image/png"}).status_code == 415, "el tipo se mira en los bytes, no en la cabecera → 415")
    ok(cm.post("/api/yo/blobs", content=PNG + b"\0" * (513 * 1024)).status_code == 413, "más de 512 KB → 413")
    g = cm.get(f"/api/yo/blobs/{hu}")
    ok(g.status_code == 200 and g.content == PNG and g.headers["content-type"] == "image/png" and g.headers["x-content-type-options"] == "nosniff", "se lee igual, con su tipo y nosniff")
    ok(co.get(f"/api/yo/blobs/{hu}").status_code == 404, "otro jugador no la ve")
    ok(cm.get("/api/yo/blobs/no-es-una-huella").status_code == 422, "huella con mala forma → 422")
    r = cm.post("/api/yo/mundos", json={"nombre": "con foto", "datos": ESCENA, "miniatura": hu}); mid2 = r.json()["id"]
    ok(r.status_code == 201 and cm.get(f"/api/yo/mundos/{mid2}").json()["miniatura"] == hu, "un mundo con miniatura propia")
    cm.delete(f"/api/yo/mundos/{[m for m in cm.get('/api/yo/mundos').json()['mundos'] if m['nombre'] == 'm0'][0]['id']}")
    ok(cm.post("/api/yo/mundos", json={"nombre": "x2", "datos": ESCENA, "miniatura": "0" * 64}).status_code == 422, "una miniatura que no es suya → 422")
    ok(cm.delete(f"/api/yo/blobs/{hu}").status_code == 200 and cm.get(f"/api/yo/mundos/{mid2}").json()["miniatura"] is None, "borrar el archivo quita la miniatura del mundo")

    print("cambiar la contraseña y el correo (C5)")
    limpiar_ritmo()
    cp, mp = crear(pre + "_p")
    cp2 = cliente(); cp2.post("/api/cuentas/entrar", json={"nombre": pre + "_p", "clave": "clave-larga-1"})
    ok(cp.post("/api/cuentas/cambiar-clave", json={"actual": "mal-mal-mal-1", "nueva": "clave-nueva-44"}).status_code == 401, "contraseña actual incorrecta → 401")
    ok(cp.post("/api/cuentas/cambiar-clave", json={"actual": "clave-larga-1", "nueva": "corta"}).status_code == 422, "nueva demasiado corta → 422")
    n0 = len(correo.ENVIADOS)
    ok(cp.post("/api/cuentas/cambiar-clave", json={"actual": "clave-larga-1", "nueva": "clave-nueva-44"}).status_code == 200, "cambiar la contraseña")
    ok(cp.get("/api/cuentas/yo").status_code == 200 and cp2.get("/api/cuentas/yo").status_code == 401, "esta sesión sigue; las demás se cierran")
    ok(len(correo.ENVIADOS) == n0 + 1, "avisa por correo")
    ok(cliente().post("/api/cuentas/entrar", json={"nombre": pre + "_p", "clave": "clave-nueva-44"}).status_code == 200, "entra con la nueva")
    n0 = len(correo.ENVIADOS)
    nuevo = f"{pre}pnuevo@ejemplo.com"
    ok(cp.post("/api/cuentas/cambiar-correo", json={"clave": "mala-mala-1", "correo": nuevo}).status_code == 401, "cambiar el correo con la contraseña mal → 401")
    ok(cp.post("/api/cuentas/cambiar-correo", json={"clave": "clave-nueva-44", "correo": mp}).status_code == 409, "el mismo correo → 409")
    ok(cp.post("/api/cuentas/cambiar-correo", json={"clave": "clave-nueva-44", "correo": ms}).status_code == 409, "el correo de otra cuenta confirmada → 409")
    ok(cp.post("/api/cuentas/cambiar-correo", json={"clave": "clave-nueva-44", "correo": nuevo}).status_code == 200, "cambiar el correo")
    y = cp.get("/api/cuentas/yo").json()
    ok(y["correo"] == nuevo and y["verificado"] is False, "queda sin confirmar")
    ok(ultimo(nuevo, "Confirma") is not None and ultimo(mp, "ha cambiado") is not None and len(correo.ENVIADOS) == n0 + 2, "enlace al nuevo y aviso al anterior")

    print("descargar mis datos y borrar la cuenta (C5)")
    limpiar_ritmo()
    cx, mx = crear(pre + "_x")
    cx.post("/api/yo/mundos", json={"nombre": "mundo x", "datos": ESCENA})
    cx.post("/api/yo/blobs", content=PNG)
    cx.put("/api/yo/inventario", json={"items": [{"uid": pre + "uidx01", "kind": "island", "params": {"shape": "disc", "size": 6}, "color": "#112233"}]})
    cod_x = cx.get("/api/cuentas/yo").json()["codigo"]
    with bd.conexion() as c:      # un objeto que creó y ya es de otra persona
        c.execute("INSERT INTO objetos (uid, tipo, creador, propietario, datos, orden, creado) VALUES (%s, 'island', %s, %s, '{}', 0, 0)", (pre + "uidotro", cod_x.lower(), "j-ajeno001"))
    ex = cx.get("/api/cuentas/exportar")
    d = ex.json()
    ok(ex.status_code == 200 and "attachment" in ex.headers["content-disposition"] and cod_x in ex.headers["content-disposition"], "la descarga llega como archivo")
    ok(d["cuenta"]["nombre"] == pre + "_x" and d["cuenta"]["correo"] == mx and len(d["objetos"]) == 1 and len(d["mundos"]) == 1 and len(d["archivos"]) == 1, "trae la cuenta, sus objetos, mundos y archivos")
    texto = ex.text.lower()
    ok(not any(k in texto for k in ('"clave"', '"sal"', "token_hash", '"hash"')), "no trae contraseña ni tokens")
    ok(cliente().get("/api/cuentas/exportar").status_code == 401, "sin sesión → 401")
    ok(cx.post("/api/cuentas/borrar", json={"clave": "mala-mala-1"}).status_code == 401, "borrar con la contraseña mal → 401")
    ok(cx.get("/api/cuentas/yo").status_code == 200, "…y la cuenta sigue ahí")
    r = cx.post("/api/cuentas/borrar", json={"clave": "clave-larga-1"})
    ok(r.status_code == 200, "borrar la cuenta con su contraseña")
    ok(cx.get("/api/cuentas/yo").status_code == 401, "la sesión muere")
    ok(fila("SELECT count(*) FROM cuentas WHERE nombre = %s", pre + "_x")[0] == 0, "la cuenta desaparece")
    ok(fila("SELECT count(*) FROM objetos WHERE propietario = %s", cod_x.lower())[0] == 0, "sus objetos también")
    ok(fila("SELECT count(*) FROM mundos m LEFT JOIN cuentas c ON c.id = m.cuenta WHERE c.id IS NULL")[0] == 0 and fila("SELECT count(*) FROM blobs b LEFT JOIN cuentas c ON c.id = b.cuenta WHERE c.id IS NULL")[0] == 0, "y no quedan mundos ni archivos huérfanos")
    ok(fila("SELECT creador FROM objetos WHERE uid = %s", pre + "uidotro")[0] == "borrado", "lo que ya es de otro se queda, con el creador anonimizado")
    ok(ultimo(mx, "eliminado") is not None, "avisa por correo")
    ok(cliente().post("/api/cuentas/entrar", json={"nombre": pre + "_x", "clave": "clave-larga-1"}).status_code == 401, "ya no entra")
    # cuenta de Google (sin contraseña): hay que escribir el nombre
    cgg = cliente(); info.update(sub="g-9", email=f"{pre}g9@ejemplo.com"); G(cgg, nombre=pre + "_g9", acepto=True)
    ok(cgg.post("/api/cuentas/borrar", json={"nombre": "otro"}).status_code == 422, "sin contraseña: hay que escribir el nombre → 422")
    ok(cgg.post("/api/cuentas/borrar", json={"nombre": pre + "_g9"}).status_code == 200 and fila("SELECT count(*) FROM identidades WHERE sub = 'g-9'")[0] == 0, "borrar una cuenta de Google se lleva también su identidad")
finally:
    with bd.conexion() as c:
        c.execute("DELETE FROM objetos WHERE uid LIKE %s OR creador LIKE 'j-ajeno%%' OR propietario LIKE 'j-ajeno%%'", (pre + "%",))
        c.execute("DELETE FROM cuentas WHERE nombre LIKE %s", (pre + "%",))
    limpiar_ritmo()

print("\nTODO BIEN" if not fallos else f"\n{len(fallos)} FALLO(S)")
sys.exit(1 if fallos else 0)
