"""
Pruebas de la aplicación de administración contra una PostgreSQL real (la del servidor, ya migrada por él):
    ADMIN_BD=postgresql://avatar3d:prueba@127.0.0.1:55432/avatar3d python admin/probar.py
Crea sus propias cuentas «adm_…» y las borra al terminar. No usa el túnel SSH ni toca el VPS.
"""
import os
import secrets
import sys
import time
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
os.environ["ADMIN_PRUEBAS"] = "1"
if not os.environ.get("ADMIN_BD"):
    sys.exit("Falta ADMIN_BD (URL de una PostgreSQL de pruebas ya migrada por backend/servidor.py).")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient  # noqa: E402

from admin import conexion, servidor  # noqa: E402

servidor.TOKEN = secrets.token_urlsafe(16)
servidor.PUERTO = 5999
conexion.abrir()
servidor._version_servidor = lambda: {"ok": True, "version": "prueba abc1234"}      # sin red
LOG = servidor.AQUI / "auditoria.log"
fallos = []


def ok(cond, msg):
    print(("  ok  " if cond else "  FALLO  ") + msg)
    if not cond:
        fallos.append(msg)


H = {"X-Token": servidor.TOKEN, "Origin": "http://testserver"}
cl = TestClient(servidor.app, base_url="http://testserver")
pre = "adm" + secrets.token_hex(2)
cods = {k: "J-" + secrets.token_hex(4).upper() for k in "ab"}


def sembrar():
    with conexion.bd() as c:
        for k, cod in cods.items():
            c.execute("INSERT INTO cuentas (codigo, nombre, correo, correo_verificado, creada) VALUES (%s, %s, %s, FALSE, %s)",
                      (cod, f"{pre}_{k}", f"{pre}_{k}@ejemplo.com", int(time.time())))
        ida = c.execute("SELECT id FROM cuentas WHERE codigo = %s", (cods["a"],)).fetchone()[0]
        c.execute("INSERT INTO sesiones (token_hash, cuenta, expira) VALUES (%s, %s, %s)", (pre + "h1", ida, int(time.time()) + 3600))
        c.execute("INSERT INTO tokens (hash, cuenta, tipo, expira) VALUES (%s, %s, 'verificar', %s)", (pre + "t1", ida, int(time.time()) + 3600))
        c.execute("INSERT INTO objetos (uid, tipo, creador, propietario, datos, orden, creado) VALUES (%s, 'island', %s, %s, '{}', 0, 0)",
                  (pre + "o1", cods["a"].lower(), cods["a"].lower()))


def limpiar():
    with conexion.bd() as c:
        c.execute("DELETE FROM objetos WHERE uid LIKE %s", (pre + "%",))
        c.execute("DELETE FROM cuentas WHERE nombre LIKE %s", (pre + "%",))


def fila(cod):
    with conexion.bd() as c:
        return c.execute("SELECT estado, correo_verificado FROM cuentas WHERE codigo = %s", (cod,)).fetchone()


try:
    sembrar()
    print("protecciones")
    ok(cl.get("/").status_code == 403, "la página sin el código de la sesión → 403")
    ok(cl.get("/?t=" + servidor.TOKEN).status_code == 200 and servidor.TOKEN in cl.get("/?t=" + servidor.TOKEN).text, "la página con el código se sirve y lleva el código dentro")
    ok(cl.get("/api/cuentas").status_code == 403, "la API sin X-Token → 403")
    ok(cl.get("/api/cuentas", headers={"X-Token": "otro"}).status_code == 403, "la API con X-Token falso → 403")
    ok(cl.post(f"/api/cuentas/{cods['a']}/suspender", headers={"X-Token": servidor.TOKEN}).status_code == 403, "un POST sin Origin → 403")
    ok(cl.post(f"/api/cuentas/{cods['a']}/suspender", headers={"X-Token": servidor.TOKEN, "Origin": "https://malo.example"}).status_code == 403, "un POST con otro Origin → 403")
    ok(cl.get("/api/cuentas", headers={**H, "Host": "malo.example"}).status_code == 403, "Host ajeno (DNS rebinding) → 403")
    ok(fila(cods["a"])[0] == "activa", "ninguno de los rechazados cambió nada")

    print("lectura")
    e = cl.get("/api/estado", headers=H).json()
    ok(e["servidor"] == "prueba abc1234" and e["cuentas"] >= 2 and "bd_tamano" in e, "estado: versión del servidor y totales")
    d = cl.get("/api/cuentas", params={"q": pre}, headers=H).json()
    ok(len(d["cuentas"]) == 2, "buscar por nombre encuentra las dos")
    a = next(x for x in d["cuentas"] if x["codigo"] == cods["a"])
    ok(a["objetos"] == 1 and a["sesiones"] == 1 and a["confirmado"] is False and a["estado"] == "activa", "la lista trae objetos, sesiones, confirmado y estado")
    ok(len(cl.get("/api/cuentas", params={"q": cods["b"].lower()}, headers=H).json()["cuentas"]) == 1, "buscar por código (sin distinguir mayúsculas)")
    ok(len(cl.get("/api/cuentas", params={"q": f"{pre}_a@ejemplo"}, headers=H).json()["cuentas"]) == 1, "buscar por correo")
    ok(len(cl.get("/api/cuentas", params={"q": "%"}, headers=H).json()["cuentas"]) == 0, "un «%» se busca como texto, no como comodín")
    ok("password" not in str(d).lower() and "hash" not in str(d).lower(), "la lista no incluye claves ni hashes")

    print("acciones")
    ca = cods["a"]
    ok(cl.post("/api/cuentas/J-NOEXIST1/suspender", headers=H).status_code == 404, "cuenta inexistente → 404")
    ok(cl.post("/api/cuentas/malo/suspender", headers=H).status_code == 422, "código con mala forma → 422")
    ok(cl.post(f"/api/cuentas/{ca}/confirmar-correo", headers=H).status_code == 200 and fila(ca)[1] is True, "confirmar el correo a mano")
    with conexion.bd() as c:
        ok(c.execute("SELECT count(*) FROM tokens WHERE hash = %s", (pre + "t1",)).fetchone()[0] == 0, "y el enlace pendiente se retira")
    ok(cl.post(f"/api/cuentas/{ca}/cerrar-sesiones", headers=H).json().get("cerradas") == 1, "cerrar sesiones")
    ok(cl.post(f"/api/cuentas/{ca}/reactivar", headers=H).status_code == 409, "reactivar una activa → 409")
    ok(cl.post(f"/api/cuentas/{ca}/borrar", json={"nombre": f"{pre}_a"}, headers=H).status_code == 409, "no se borra una cuenta activa → 409 (hay que suspender antes)")
    ok(cl.post(f"/api/cuentas/{ca}/suspender", headers=H).status_code == 200 and fila(ca)[0] == "suspendida", "suspender")
    ok(cl.post(f"/api/cuentas/{ca}/suspender", headers=H).status_code == 409, "suspender dos veces → 409")
    ok(cl.post(f"/api/cuentas/{ca}/borrar", json={"nombre": "otro"}, headers=H).status_code == 422, "borrar con el nombre mal escrito → 422")
    ok(cl.post(f"/api/cuentas/{ca}/borrar", headers=H).status_code == 422, "borrar sin nombre → 422")
    ok(cl.post(f"/api/cuentas/{ca}/reactivar", headers=H).status_code == 200 and fila(ca)[0] == "activa", "reactivar")
    cl.post(f"/api/cuentas/{ca}/suspender", headers=H)
    r = cl.post(f"/api/cuentas/{ca}/borrar", json={"nombre": f"{pre}_a"}, headers=H)
    ok(r.status_code == 200 and r.json()["objetos"] == 1 and fila(ca) is None, "borrar (suspendida + nombre exacto): la cuenta desaparece")
    with conexion.bd() as c:
        ok(c.execute("SELECT count(*) FROM objetos WHERE uid = %s", (pre + "o1",)).fetchone()[0] == 0, "…y sus objetos también")
    ok(fila(cods["b"]) is not None, "la otra cuenta sigue intacta")

    print("auditoría")
    t = LOG.read_text(encoding="utf-8") if LOG.exists() else ""
    ok(all(x in t for x in ("confirmar-correo", "cerrar-sesiones", "suspender", "reactivar", "borrar")), "cada acción queda anotada")
    ok("@ejemplo.com" not in t, "el registro no guarda correos")
finally:
    limpiar()
    # quita del registro de la prueba solo lo suyo
    if LOG.exists():
        LOG.write_text("".join(l for l in LOG.read_text(encoding="utf-8").splitlines(True) if pre not in l), encoding="utf-8")

print("\nTODO BIEN" if not fallos else f"\n{len(fallos)} FALLO(S)")
sys.exit(1 if fallos else 0)
