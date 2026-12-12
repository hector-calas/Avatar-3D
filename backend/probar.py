"""
Prueba de extremo a extremo del servidor contra una base PostgreSQL real (no toca nada fuera de ella: usa nombres con prefijo aleatorio).

    $env:AVATAR3D_BD = "postgresql://avatar3d:prueba@127.0.0.1:55432/avatar3d"
    python backend/probar.py

Comprueba cuentas (registro, duplicado, entrada, límite de intentos, salida), aislamiento del inventario entre jugadores, creador y
propietario fijados por el servidor, orden, modo administrador y que los datos sobreviven a reabrir la conexión.
"""
import os
import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.pop("AVATAR3D_ADMIN", None)
os.environ["AVATAR3D_CORREO"] = "memoria"                # los correos no salen: quedan en correo.ENVIADOS
from fastapi.testclient import TestClient  # noqa: E402

from backend import bd, correo, servidor  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
fallos = []


def ok(cond, msg):
    print(("  ok  " if cond else "  FALLO  ") + msg)
    if not cond:
        fallos.append(msg)


def isla(uid, **p):
    return {"uid": uid, "kind": "island", "creator": "falsificado", "owner": "falsificado", "params": {"shape": "disc", "size": 8, **p}, "color": "#112233"}


def limpiar_ritmo():
    with bd.conexion() as c:                                   # el límite de ritmo persiste en la base: la prueba parte y acaba sin rastro
        c.execute("DELETE FROM ritmo WHERE clave LIKE 'reg:%' OR clave LIKE 'ent:%'")


limpiar_ritmo()
pre = "t" + secrets.token_hex(3)
a, b = pre + "_a", pre + "_b"
ma, mb = f"{a}@ejemplo.com", f"{b}@ejemplo.com"
with TestClient(servidor.app, base_url="https://testserver") as ca, TestClient(servidor.app, base_url="https://testserver") as cb:
    print("cuentas")
    r = ca.post("/api/cuentas/registro", json={"nombre": a, "correo": ma, "clave": "clave-larga-1", "acepto": True})
    ok(r.status_code == 201 and r.json()["codigo"].startswith("J-"), "registro devuelve código J-…")
    cod_a = r.json()["codigo"]
    ok("avatar3d_sesion" in r.cookies and "secure" in r.headers["set-cookie"].lower() and "httponly" in r.headers["set-cookie"].lower(), "cookie HttpOnly y Secure")
    ok(ca.post("/api/cuentas/registro", json={"nombre": a.upper(), "correo": "otro_" + ma, "clave": "otra-clave-22", "acepto": True}).status_code == 409, "nombre repetido (sin distinguir mayúsculas) → 409")
    ok(ca.get("/api/cuentas/yo").json()["nombre"] == a, "yo devuelve la cuenta de la sesión")
    ok(cb.post("/api/cuentas/registro", json={"nombre": b, "correo": mb, "clave": "clave-larga-2", "acepto": True}).status_code == 201, "segunda cuenta")
    ok(cb.post("/api/cuentas/registro", data="x").status_code == 415, "sin JSON → 415")

    print("correo y verificación")
    def reg(**kw):
        d = {"nombre": pre + "_x", "correo": f"{pre}x@ejemplo.com", "clave": "clave-larga-3", "acepto": True}; d.update(kw)
        return TestClient(servidor.app, base_url="https://testserver").post("/api/cuentas/registro", json=d)
    r = reg(correo="no-es-un-correo"); ok(r.status_code == 422 and r.json()["detail"] == "correo", "correo mal escrito → 422 «correo»")
    r = reg(correo=None); ok(r.status_code == 422 and r.json()["detail"] == "correo", "sin correo no se puede registrar")
    r = reg(clave="corta1"); ok(r.status_code == 422 and r.json()["detail"] == "clave", "contraseña de menos de 10 → 422 «clave»")
    r = reg(clave="password123"); ok(r.status_code == 422 and r.json()["detail"] == "clave", "contraseña de las más comunes → 422 «clave»")
    r = reg(nombre="a b"); ok(r.status_code == 422 and r.json()["detail"] == "nombre", "nombre con espacio → 422 «nombre»")
    r = reg(nombre=pre + "_otro", correo=ma.upper()); ok(r.status_code == 409 and r.json()["detail"] == "correo", "correo repetido (sin distinguir mayúsculas) → 409 «correo»")
    yo_a = ca.get("/api/cuentas/yo").json()
    ok(yo_a["correo"] == ma and yo_a["verificado"] is False and "id" not in yo_a, "yo: correo, sin verificar y sin exponer el id")
    mails = [m for m in correo.ENVIADOS if m["a"] == ma]
    ok(len(mails) == 1 and "/?verificar=" in mails[0]["texto"], "al registrarse llega un correo con el enlace de confirmación")
    tok = mails[0]["texto"].split("/?verificar=")[1].split()[0]
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": "x" * 30}).status_code == 400, "token inventado → 400")
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": "corto"}).status_code == 422, "token de forma no válida → 422")
    r = TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": tok})
    ok(r.status_code == 200 and r.json()["nombre"] == a, "el enlace confirma el correo (sin sesión: vale en otro navegador)")
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": tok}).status_code == 400, "el token solo vale una vez")
    ok(ca.get("/api/cuentas/yo").json()["verificado"] is True, "yo: ahora verificado")
    ok(ca.post("/api/cuentas/reenviar").json().get("ya") is True, "reenviar con el correo ya verificado no envía nada")
    n0 = len(correo.ENVIADOS)
    ok(cb.post("/api/cuentas/reenviar").status_code == 200 and len(correo.ENVIADOS) == n0 + 1, "reenviar a una cuenta sin verificar envía un correo nuevo")
    tok_b = correo.ENVIADOS[-1]["texto"].split("/?verificar=")[1].split()[0]
    with bd.conexion() as c:
        c.execute("UPDATE tokens SET expira = 1 WHERE hash = %s", (servidor._digest(tok_b),))
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": tok_b}).status_code == 400, "un token caducado no vale")
    for _ in range(2):
        cb.post("/api/cuentas/reenviar")
    ok(cb.post("/api/cuentas/reenviar").status_code == 429, "más de 3 reenvíos por hora → 429")
    ok(TestClient(servidor.app).post("/api/cuentas/reenviar").status_code == 401, "reenviar sin sesión → 401")
    with bd.conexion() as c:                                   # cuenta anterior al correo: sin correo
        c.execute("UPDATE cuentas SET correo = NULL, correo_verificado = FALSE WHERE nombre = %s", (b,))
    ok(cb.post("/api/cuentas/reenviar").status_code in (409, 429), "reenviar sin correo en la cuenta → no envía")
    ok(cb.post("/api/cuentas/correo", json={"correo": ma}).status_code == 409, "añadir un correo que ya es de otra cuenta → 409")
    n0 = len(correo.ENVIADOS)
    ok(cb.post("/api/cuentas/correo", json={"correo": mb}).status_code == 200 and len(correo.ENVIADOS) == n0 + 1, "cuenta antigua: añadir correo envía el enlace")
    tok_mb = correo.ENVIADOS[-1]["texto"].split("/?verificar=")[1].split()[0]
    n0 = len(correo.ENVIADOS)
    ok(cb.post("/api/cuentas/correo", json={"correo": "otro_" + mb}).status_code == 200 and len(correo.ENVIADOS) == n0 + 1, "sin confirmar, el correo se puede corregir y llega otro enlace")
    ok(cb.get("/api/cuentas/yo").json()["correo"] == "otro_" + mb, "yo: el correo corregido")
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": tok_mb}).status_code == 400, "el enlace del correo equivocado ya no vale")
    tok_nuevo = correo.ENVIADOS[-1]["texto"].split("/?verificar=")[1].split()[0]
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": tok_nuevo}).status_code == 200, "el enlace del correo corregido confirma")
    ok(cb.post("/api/cuentas/correo", json={"correo": mb}).status_code == 409, "con el correo confirmado ya no se cambia por aquí")

    print("liberar el correo sin confirmar (1 hora)")
    limpiar_ritmo()                                            # el límite de altas por IP (5 por hora) ya se ha probado: aquí interesa la lógica del correo
    ca2 = TestClient(servidor.app, base_url="https://testserver")
    mt = f"{pre}robado@ejemplo.com"
    ok(ca2.post("/api/cuentas/registro", json={"nombre": pre + "_okup", "correo": mt, "clave": "clave-larga-4", "acepto": True}).status_code == 201, "alguien reserva un correo (sin confirmarlo)")
    tok_v = correo.ENVIADOS[-1]["texto"].split("/?verificar=")[1].split()[0]
    limpiar_ritmo()
    ok(reg(nombre=pre + "_due", correo=mt).status_code == 409, "dentro de la primera hora el correo sigue reservado → 409")
    ca2.post("/api/cuentas/reenviar")
    with bd.conexion() as c:
        d0 = c.execute("SELECT correo_desde FROM cuentas WHERE nombre = %s", (pre + "_okup",)).fetchone()[0]
    ok(d0 is not None, "la cuenta guarda cuándo reservó el correo")
    with bd.conexion() as c:
        d1 = c.execute("SELECT correo_desde FROM cuentas WHERE nombre = %s", (pre + "_okup",)).fetchone()[0]
        c.execute("UPDATE cuentas SET correo_desde = %s WHERE nombre = %s", (int(__import__("time").time()) - 3700, pre + "_okup"))
    ok(d1 == d0, "pedir otro enlace no alarga la reserva")
    limpiar_ritmo()
    r = reg(nombre=pre + "_due", correo=mt.upper())
    ok(r.status_code == 201, "pasada la hora, su dueño de verdad puede registrarse con ese correo")
    with bd.conexion() as c:
        f = c.execute("SELECT correo, correo_verificado FROM cuentas WHERE nombre = %s", (pre + "_okup",)).fetchone()
        n_tok = c.execute("SELECT count(*) FROM tokens t JOIN cuentas c ON c.id = t.cuenta WHERE c.nombre = %s", (pre + "_okup",)).fetchone()[0]
    ok(f == (None, False) and n_tok == 0, "la cuenta que lo reservó se queda sin correo y sin enlaces pendientes")
    ok(TestClient(servidor.app).post("/api/cuentas/verificar", json={"token": tok_v}).status_code == 400, "el enlace viejo ya no confirma nada")
    ok(ca2.get("/api/cuentas/yo").json()["correo"] is None, "yo: la cuenta liberada ve que no tiene correo")
    ok(ca2.post("/api/cuentas/reenviar").status_code == 409, "reenviar sin correo → 409 (debe añadir uno)")
    # un correo confirmado no se libera nunca, por viejo que sea
    with bd.conexion() as c:
        c.execute("UPDATE cuentas SET correo_desde = 1 WHERE nombre = %s", (a,))
    limpiar_ritmo()
    ok(reg(nombre=pre + "_otr2", correo=ma).status_code == 409, "un correo confirmado no se libera nunca")

    print("entrada y límite")
    cc = TestClient(servidor.app, base_url="https://testserver")
    ok(cc.post("/api/cuentas/entrar", json={"nombre": a, "clave": "mala-clave-9"}).status_code == 401, "clave mala → 401")
    ok(cc.post("/api/cuentas/entrar", json={"nombre": pre + "_nadie", "clave": "mala-clave-9"}).status_code == 401, "nombre inexistente → 401 igual")
    ok(cc.post("/api/cuentas/entrar", json={"nombre": a.upper(), "clave": "clave-larga-1"}).status_code == 200, "entrar bien (sin distinguir mayúsculas)")
    ok(cc.get("/api/cuentas/yo").status_code == 200, "la sesión nueva vale")
    cd = TestClient(servidor.app, base_url="https://testserver")
    r = cd.post("/api/cuentas/entrar", json={"nombre": ma.upper(), "clave": "clave-larga-1"})
    ok(r.status_code == 200 and r.json()["nombre"] == a, "también se entra con el correo (sin distinguir mayúsculas)")
    ok(cd.post("/api/cuentas/entrar", json={"nombre": "no es nada", "clave": "x"}).status_code == 422, "usuario que no es nombre ni correo → 422")
    for _ in range(8):
        cc.post("/api/cuentas/entrar", json={"nombre": b, "clave": "mala-clave-9"})
    ok(cc.post("/api/cuentas/entrar", json={"nombre": b, "clave": "clave-larga-2"}).status_code == 429, "8 fallos seguidos bloquean al nombre → 429")

    print("inventario")
    ok(TestClient(servidor.app).get("/api/yo/inventario").status_code == 401, "sin sesión → 401")
    u1, u2, u3 = pre + "uid1aa", pre + "uid2bb", pre + "uid3cc"
    r = ca.put("/api/yo/inventario", json={"items": [isla(u1, size=99), isla(u2), isla(u3)]}).json()["items"]
    ok(len(r) == 3 and all(i["creator"] == cod_a.lower() and i["owner"] == cod_a.lower() for i in r), "creador y propietario los pone el servidor")
    ok(r[0]["params"]["size"] == 20.0, "los parámetros se recortan a su rango")
    ok([i["uid"] for i in ca.get("/api/yo/inventario").json()["items"]] == [u1, u2, u3], "se lee en el mismo orden")
    ca.put("/api/yo/inventario", json={"items": [isla(u3), isla(u1)]})
    ok([i["uid"] for i in ca.get("/api/yo/inventario").json()["items"]] == [u3, u1], "reordenar y quitar uno")
    rb = cb.put("/api/yo/inventario", json={"items": [isla(u1), isla(pre + "uid4dd")]}).json()["items"]
    ok([i["uid"] for i in rb] == [pre + "uid4dd"], "un uid de otro jugador no se puede reclamar")
    ok([i["uid"] for i in ca.get("/api/yo/inventario").json()["items"]] == [u3, u1], "el inventario ajeno no cambia")
    ok(ca.put("/api/yo/inventario", json={"items": [isla(u3)] * 3}).json()["items"].__len__() == 1, "uid repetido se une")
    ok(ca.put("/api/yo/inventario", json={"items": "no"}).status_code == 400, "forma no válida → 400")
    ca.put("/api/yo/inventario", json={"items": []})
    ok(ca.get("/api/yo/inventario").json()["items"] == [], "lista vacía vacía el inventario")
    ca.put("/api/yo/inventario", json={"items": [isla(u1)]})

    print("persistencia y salida")
    bd.cerrar()                                                                       # como un reinicio del servidor
    ok(ca.get("/api/cuentas/yo").status_code == 200 and len(ca.get("/api/yo/inventario").json()["items"]) == 1, "sesión e inventario sobreviven a reiniciar")
    ok(ca.post("/api/cuentas/salir").status_code == 200 and ca.get("/api/cuentas/yo").status_code == 401, "salir cierra la sesión")
    cc.post("/api/cuentas/salir")

    print("administrador")
    ok(TestClient(servidor.app).get("/api/salud").json()["admin"] is False, "salud: administrador cerrado")
    os.environ["AVATAR3D_ADMIN"] = "1"
    adm = TestClient(servidor.app)
    ok(adm.put("/api/yo/inventario", json={"items": [isla(pre + "loc1aa")]}).json()["items"][0]["owner"] == "local", "con AVATAR3D_ADMIN=1 el inventario sin sesión es «local»")
    del os.environ["AVATAR3D_ADMIN"]

    with bd.conexion() as c:                                   # limpiar lo de esta prueba
        c.execute("DELETE FROM objetos WHERE uid LIKE %s OR propietario = 'local' AND uid LIKE %s", (pre + "%", pre + "%"))
        c.execute("DELETE FROM cuentas WHERE nombre LIKE %s", (pre + "%",))
        c.execute("DELETE FROM ritmo WHERE clave LIKE %s", ("%" + pre + "%",))
        c.execute("DELETE FROM ritmo WHERE clave LIKE %s", ("%" + pre + "%",))

print("\nTODO BIEN" if not fallos else f"\n{len(fallos)} FALLOS: " + "; ".join(fallos))
sys.exit(1 if fallos else 0)
