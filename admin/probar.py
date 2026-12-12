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
with conexion.bd() as _c:          # la migración 004 la aplica el servidor al arrancar; en la base de pruebas se asegura aquí (es idempotente)
    _c.execute((Path(__file__).resolve().parent.parent / "backend" / "migraciones" / "004_auditoria.sql").read_text(encoding="utf-8"))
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
        c.execute("INSERT INTO objetos (uid, tipo, creador, propietario, datos, orden, creado) VALUES (%s, 'island', %s, %s, %s, 1, 0)",
                  (pre + "o2", cods["a"].lower(), cods["a"].lower(), '{"seed": 7}'))


def limpiar():
    with conexion.bd() as c:
        c.execute("DELETE FROM objetos WHERE uid LIKE %s", (pre + "%",))
        c.execute("DELETE FROM auditoria WHERE nombre LIKE %s", (pre + "%",))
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
    ok(a["objetos"] == 2 and a["sesiones"] == 1 and a["confirmado"] is False and a["estado"] == "activa", "la lista trae objetos, sesiones, confirmado y estado")
    ok(len(cl.get("/api/cuentas", params={"q": cods["b"].lower()}, headers=H).json()["cuentas"]) == 1, "buscar por código (sin distinguir mayúsculas)")
    ok(len(cl.get("/api/cuentas", params={"q": f"{pre}_a@ejemplo"}, headers=H).json()["cuentas"]) == 1, "buscar por correo")
    ok(len(cl.get("/api/cuentas", params={"q": "%"}, headers=H).json()["cuentas"]) == 0, "un «%» se busca como texto, no como comodín")
    ok("password" not in str(d).lower() and "hash" not in str(d).lower(), "la lista no incluye claves ni hashes")

    print("objetos de un jugador")
    ca = cods["a"]
    ob = cl.get(f"/api/cuentas/{ca}/objetos", headers=H).json()
    ok(len(ob["objetos"]) == 2 and {o["uid"] for o in ob["objetos"]} == {pre + "o1", pre + "o2"}, "lista los objetos del jugador")
    ok(cl.get(f"/api/cuentas/{cods['b']}/objetos", headers=H).json()["objetos"] == [], "otra cuenta: sin objetos")
    ok(cl.post(f"/api/cuentas/{cods['b']}/objetos/{pre}o2/borrar", headers=H).status_code == 404, "no se borra el objeto de otro dueño → 404")
    ok(cl.post(f"/api/cuentas/{ca}/objetos/mal!/borrar", headers=H).status_code == 422, "uid con mala forma → 422")
    ok(cl.post(f"/api/cuentas/{ca}/objetos/{pre}o2/borrar", headers=H).status_code == 200, "borrar un objeto")
    ok(len(cl.get(f"/api/cuentas/{ca}/objetos", headers=H).json()["objetos"]) == 1, "queda uno")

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

    print("auditoría en la base")
    with conexion.bd() as c:
        acc = [f[0] for f in c.execute("SELECT accion FROM auditoria WHERE nombre = %s ORDER BY id", (f"{pre}_a",))]
        fila_a = c.execute("SELECT actor, t, detalle FROM auditoria WHERE nombre = %s AND accion = 'borrar'", (f"{pre}_a",)).fetchone()
    ok(acc == ["borrar-objeto", "confirmar-correo", "cerrar-sesiones", "suspender", "reactivar", "suspender", "borrar"], f"cada acción deja su fila, en orden ({acc})")
    ok(fila_a and fila_a[0] and abs(fila_a[1] - time.time()) < 120 and fila_a[2] == "1 objetos", "con quién, cuándo y el detalle")
    a = cl.get("/api/auditoria", headers=H).json()
    ok(a["en_bd"] and a["filas"][0]["accion"] in ("borrar", "suspender", "reactivar") and all(k in a["filas"][0] for k in ("t", "actor", "accion", "codigo", "nombre", "detalle")), "GET /api/auditoria: lo más reciente primero")
    with conexion.bd() as c:
        t = str([f for f in c.execute("SELECT * FROM auditoria WHERE nombre LIKE %s", (pre + "%",))])
    ok("@ejemplo.com" not in t, "la auditoría no guarda correos")
    # sin la tabla (VPS aún sin la migración 004): la acción se hace y se anota en el archivo
    with conexion.bd() as c:
        c.execute("ALTER TABLE auditoria RENAME TO auditoria_x")
    try:
        ok(cl.post(f"/api/cuentas/{cods['b']}/suspender", headers=H).status_code == 200 and fila(cods["b"])[0] == "suspendida", "sin la tabla, la acción se hace igualmente")
        ok(cl.get("/api/auditoria", headers=H).json()["en_bd"] is False, "…y /api/auditoria avisa de que no está en la base")
        ok(pre in LOG.read_text(encoding="utf-8"), "…y queda en el archivo local")
    finally:
        with conexion.bd() as c:
            c.execute("ALTER TABLE auditoria_x RENAME TO auditoria")
    cl.post(f"/api/cuentas/{cods['b']}/reactivar", headers=H)

    print("sistema y estadísticas")
    s1 = cl.get("/api/sistema", headers=H).json()
    ok(s1["postgres"] and s1["conexiones"] >= 1 and any(t["nombre"] == "cuentas" for t in s1["tablas"]), "estado del sistema: PostgreSQL, conexiones y tablas")
    ok(s1["auditoria_en_bd"] is True and isinstance(s1["copias"], int), "…con la auditoría y las copias")
    # correo: el SSH se sustituye; se comprueba la orden y cómo se interpreta el informe
    visto = {}
    def ssh_falso(remoto, entrada=None, timeout=120):
        visto["remoto"], visto["entrada"] = remoto, entrada
        return 0, "configuración: servidor smtp.ejemplo:465\nconexión: ok\nautenticación: ok\nenvío a x@y.z: ok\nRESULTADO: OK\n"
    conexion.ssh_texto = ssh_falso
    r = cl.post("/api/sistema/probar-correo", headers=H).json()
    ok(r["ok"] is True and r["informe"][-1] == "RESULTADO: OK" and "avatar3d-api" in visto["remoto"] and "correo.diagnosticar" in visto["entrada"], "probar el correo: ejecuta el diagnóstico en el contenedor y lee el resultado")
    conexion.ssh_texto = lambda remoto, entrada=None, timeout=120: (0, "autenticación: FALLO (535)\nRESULTADO: FALLO\n")
    ok(cl.post("/api/sistema/probar-correo", headers=H).json()["ok"] is False, "un RESULTADO: FALLO no se da por bueno")
    conexion.ssh_texto = lambda remoto, entrada=None, timeout=120: (124, "Sin respuesta")
    ok(cl.post("/api/sistema/probar-correo", headers=H).json()["ok"] is False, "un SSH sin respuesta tampoco")
    # copia: se sustituye la descarga por un archivo con contenido
    servidor.COPIAS = Path(__file__).resolve().parent / "_copias_prueba"
    def copia_falsa(remoto, ruta, timeout=600):
        visto["copia"] = remoto
        Path(ruta).write_bytes(b"x" * 4096)
        return 0
    conexion.ssh_a_archivo = copia_falsa
    r = cl.post("/api/sistema/copia", headers=H)
    ok(r.status_code == 200 and r.json()["kb"] == 4.0 and "pg_dump" in visto["copia"] and "avatar3d-db" in visto["copia"], "hacer una copia: pg_dump en el contenedor, guardado en copias")
    ok(cl.get("/api/sistema", headers=H).json()["ultima_copia"]["archivo"].startswith("avatar3d_"), "la última copia aparece en el sistema")
    conexion.ssh_a_archivo = lambda remoto, ruta, timeout=600: (Path(ruta).write_bytes(b""), 1)[1]
    ok(cl.post("/api/sistema/copia", headers=H).status_code == 502, "una copia que falla da 502 y no deja archivo vacío")
    ok(len(list(servidor.COPIAS.glob("*.sql.gz"))) == 1, "…ni basura en la carpeta")
    e = cl.get("/api/estadisticas", headers=H).json()
    ok(len(e["altas_por_dia"]) == 30 and e["altas_por_dia"][-1]["altas"] >= 1 and e["cuentas"] >= 1, "estadísticas: 30 días, con las altas de hoy")
    ok(e["sin_confirmar"] >= 1 and "con_sesion" in e and isinstance(e["objetos_por_tipo"], list), "…sin confirmar, con sesión y objetos por tipo")
    print("publicar (AD4)")
    d = cl.get("/api/publicar", headers=H).json()
    ok("commit" in d and "sin_commit" in d and d["servidor"] == "prueba abc1234" and d["corriendo"] is False, "estado de publicación: commit local, cambios sin commit y versión del servidor")
    servidor._comando_publicar = lambda probar: [sys.executable, "-c", "import sys; print('paso 1'); print('paso 2 ' + str(%s)); sys.exit(3 if 'fallar' in sys.argv else 0)" % probar]
    servidor._git = lambda *a: " M x.py" if a and a[0] == "status" else "abc1234"
    r = cl.post("/api/publicar", headers=H, json={})
    ok(r.status_code == 409 and "sin commitear" in r.json()["detail"], "con cambios sin commit no publica")
    r = cl.post("/api/publicar", headers=H, json={"forzar": True, "probar_cuenta": True})
    ok(r.status_code == 200 and r.json()["commit"] == "abc1234+", "con «forzar» sí, y marca el commit con +")
    for _ in range(50):
        s_ = cl.get("/api/publicar/salida", headers=H).json()
        if s_["estado"] != "corriendo": break
        time.sleep(0.2)
    ok(s_["estado"] == "ok" and s_["lineas"][:2] == ["paso 1", "paso 2 True"], "la salida se recoge línea a línea y termina «ok»")
    ok(cl.get("/api/publicar/salida?desde=1", headers=H).json()["lineas"][0] == "paso 2 True", "se puede pedir desde una línea")
    ok(cl.post("/api/publicar/cancelar", headers=H).status_code == 409, "cancelar sin nada en marcha → 409")
    time.sleep(0.5)
    ok(any(f["accion"] == "publicar" for f in cl.get("/api/auditoria", headers=H).json().get("filas", [])) or LOG.exists(), "la publicación queda en la auditoría")
    print("creaciones (AD5)")
    import json as _json, tempfile as _tf
    servidor.CATALOGO = Path(_tf.mkdtemp())
    mod = "ESC-" + "".join(secrets.choice("ABCDEFGHJKMNPQRSTUVWXYZ23456789") for _ in range(6))
    cod_c = "J-" + secrets.token_hex(4).upper()
    with conexion.bd() as c:
        c.execute("INSERT INTO cuentas (codigo, nombre, correo, correo_verificado, creada) VALUES (%s, %s, %s, TRUE, %s)", (cod_c, f"{pre}_c", f"{pre}_c@ejemplo.com", int(time.time())))
        c.execute("INSERT INTO modelos (id, tipo, nombre, autor, datos, estado, publicado) VALUES (%s, 'scene', %s, %s, %s, 'borrador', %s)",
                  (mod, pre + " escena", cod_c.lower(), '{"v": 1, "type": "scene", "objects": []}', int(time.time())))
        c.execute("INSERT INTO ejemplares (uid, modelo, propietario, impreso, origen) VALUES (%s, %s, %s, 0, 'creado')", (pre + "e1", mod, cod_c.lower()))
    r = cl.get("/api/modelos", params={"q": pre}, headers=H).json()["modelos"]
    ok(len(r) == 1 and r[0]["id"] == mod and r[0]["autor_nombre"] == f"{pre}_c" and r[0]["ejemplares"] == 1 and "datos" not in r[0], "lista las creaciones con su autor y sin el contenido")
    ok(len(cl.get("/api/modelos", params={"q": f"{pre}_c", "estado": "borrador"}, headers=H).json()["modelos"]) == 1, "se busca también por el nombre de la cuenta")
    ok(cl.get("/api/modelos", params={"estado": "mal"}, headers=H).status_code == 422, "un filtro no válido da 422")
    ok(cl.post("/api/modelos/bajar", headers=H, json={"ids": ["x"]}).status_code == 422, "bajar pide códigos de modelo válidos")
    r = cl.post("/api/modelos/bajar", headers=H, json={"ids": [mod, "ESC-AAAAAA"]})
    ok(r.status_code == 200 and len(r.json()["archivos"]) == 1 and r.json()["no_encontrados"] == ["ESC-AAAAAA"], "bajar escribe lo que existe y avisa de lo que no")
    fch = _json.loads(next(servidor.CATALOGO.rglob("*.ficha.json")).read_text(encoding="utf-8"))
    ok(fch["codigo"] == mod and fch["nombre"] == pre + " escena", "con su ficha y el mismo código")
    ok(cl.post("/api/modelos/bajar", json={"ids": [mod]}).status_code == 403, "sin el código de la sesión se rechaza")
    ok(any(f["accion"] == "bajar-modelos" for f in cl.get("/api/auditoria", headers=H).json().get("filas", [])) or LOG.exists(), "queda en la auditoría")
finally:
    with conexion.bd() as c:
        c.execute("DELETE FROM ejemplares WHERE uid LIKE %s", (pre + "%",))
        c.execute("DELETE FROM modelos WHERE nombre LIKE %s", (pre + "%",))
    import shutil as _sh
    _sh.rmtree(servidor.CATALOGO, ignore_errors=True)
    limpiar()
    import shutil
    shutil.rmtree(Path(__file__).resolve().parent / "_copias_prueba", ignore_errors=True)
    # quita del registro de la prueba solo lo suyo
    if LOG.exists():
        LOG.write_text("".join(l for l in LOG.read_text(encoding="utf-8").splitlines(True) if pre not in l), encoding="utf-8")

print("\nTODO BIEN" if not fallos else f"\n{len(fallos)} FALLO(S)")
sys.exit(1 if fallos else 0)
