"""
Pruebas del mercado (M0) contra una PostgreSQL real: importador, obtener (idempotente y atómico), series únicas bajo carga, colección solo de lo
propio, contenido solo con ejemplar, dependencias, tiradas limitadas y administrador.

    $env:AVATAR3D_BD = "postgresql://avatar3d:prueba@127.0.0.1:55432/avatar3d"
    python backend/probar_mercado.py
"""
import json
import os
import sys
import tempfile
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.pop("AVATAR3D_ADMIN", None)
os.environ["AVATAR3D_CORREO"] = "memoria"
from fastapi.testclient import TestClient  # noqa: E402

from backend import bd, catalogo, correo, mercado, servidor  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
fallos = []
URL = "https://testserver"
SUF = os.urandom(3).hex()


def ok(cond, msg):
    print(("  ok  " if cond else "  FALLO  ") + msg)
    if not cond:
        fallos.append(msg)


def cliente():
    return TestClient(servidor.app, base_url=URL)


def crear(nombre, confirmar=True):
    cl, mail = cliente(), f"{nombre}@ejemplo.com"
    with bd.conexion() as c:
        c.execute("DELETE FROM ritmo")                       # el límite de registros por dirección no es lo que se prueba aquí
    r = cl.post("/api/cuentas/registro", json={"nombre": nombre, "correo": mail, "clave": "clave-larga-1", "acepto": True})
    assert r.status_code == 201, r.text
    if confirmar:
        tok = [m for m in correo.ENVIADOS if m["a"] == mail][-1]["texto"].split("/?verificar=")[1].split()[0]
        assert cliente().post("/api/cuentas/verificar", json={"token": tok}).status_code == 200
    return cl


def fila(sql, *p):
    with bd.conexion() as c:
        return c.execute(sql, p).fetchone()


def escribir(carpeta, tipo, nombre, datos, ficha=None):
    d = Path(carpeta) / tipo
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{nombre}.json").write_text(json.dumps(datos), encoding="utf-8")
    if ficha:
        (d / f"{nombre}.ficha.json").write_text(json.dumps(ficha), encoding="utf-8")


with bd.conexion() as c:
    c.execute("DELETE FROM ritmo")

print("— dependencias (sin base de datos)")
D = mercado.dependencias_directas
ok(D({"items": [{"modelo": "PIE-AAAAAA"}, {"x": [{"modelo": "PIE-AAAAAA"}, {"modelo": "ESC-BBBBBB"}]}, {"modelo": "tonto"}]}) == {"PIE-AAAAAA": 2, "ESC-BBBBBB": 1},
   "se encuentran los modelos nombrados en cualquier parte y se cuentan las veces")
P = mercado.resolver({"ESC-AAAAAA": {"PIE-BBBBBB": 2}, "PIE-BBBBBB": {"PIE-CCCCCC": 3}, "PIE-CCCCCC": {}})
ok(P["ESC-AAAAAA"] == {"PIE-BBBBBB": 2, "PIE-CCCCCC": 6}, "la lista es plana, transitiva y multiplica las veces")
try:
    mercado.resolver({"PIE-AAAAAA": {"PIE-BBBBBB": 1}, "PIE-BBBBBB": {"PIE-AAAAAA": 1}})
    ok(False, "un ciclo se rechaza")
except ValueError:
    ok(True, "un ciclo se rechaza")
try:
    mercado.resolver({"ESC-AAAAAA": {f"PIE-{i:06d}".replace("0", "A").replace("1", "B"): 1 for i in range(250)}})
    ok(False, "más de 200 dependencias se rechaza")
except ValueError:
    ok(True, "más de 200 dependencias se rechaza")

print("— importador")
tmp = tempfile.mkdtemp()
pieza = lambda n: {"v": 2, "type": "piece", "name": n, "items": []}
escribir(tmp, "piece", "a", pieza("Pieza A " + SUF))
escribir(tmp, "piece", "b", pieza("Pieza B " + SUF))                       # será la limitada
escribir(tmp, "piece", "c", pieza("Pieza C " + SUF))
escribir(tmp, "avatar", "av", {"v": 2, "name": "Avatar " + SUF, "shape": "pear"})
r = catalogo.importar(Path(tmp))
ok(r["modelos"] == 4 and r["nuevos"] == 4, f"se importan los 4 modelos nuevos ({r})")
fichas = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in Path(tmp).rglob("*.ficha.json")}
cod = {k.removesuffix(".ficha"): v["codigo"] for k, v in fichas.items()}
A, B, C, AV = cod["a"], cod["b"], cod["c"], cod["av"]
ok(all(mercado.CODIGO.match(v) for v in cod.values()), "cada modelo recibe un código válido y se escribe en su ficha")
ok(A.startswith("PIE-") and AV.startswith("AVA-"), "el prefijo sale del tipo")
r2 = catalogo.importar(Path(tmp))
ok(r2["nuevos"] == 0 and r2["cambiados"] == 0, f"importar otra vez no cambia nada ({r2})")
ok({k.removesuffix('.ficha'): json.loads(p.read_text(encoding='utf-8'))['codigo'] for k, p in ((q.stem, q) for q in Path(tmp).rglob('*.ficha.json'))} == cod,
   "los códigos no cambian al reimportar")
# composiciones: escena S (A×2, B, y la pieza anidada N que usa C), pieza anidada N, y una escena limitada L que pide A
escribir(tmp, "piece", "n", {"v": 2, "type": "piece", "name": "Anidada " + SUF, "items": [{"modelo": C}]})
escribir(tmp, "scene", "s", {"v": 1, "type": "scene", "name": "Escena " + SUF, "objects": [{"modelo": A}, {"modelo": A}, {"modelo": B}, {"modelo": None}]})
catalogo.importar(Path(tmp))
N = json.loads((Path(tmp) / "piece" / "n.ficha.json").read_text(encoding="utf-8"))["codigo"]
escribir(tmp, "scene", "s", {"v": 1, "type": "scene", "name": "Escena " + SUF, "objects": [{"modelo": A}, {"modelo": A}, {"modelo": B}, {"modelo": N}]})
escribir(tmp, "scene", "l", {"v": 1, "type": "scene", "name": "Limitada " + SUF, "objects": [{"modelo": A}]})
r3 = catalogo.importar(Path(tmp))
S = json.loads((Path(tmp) / "scene" / "s.ficha.json").read_text(encoding="utf-8"))["codigo"]
L = json.loads((Path(tmp) / "scene" / "l.ficha.json").read_text(encoding="utf-8"))["codigo"]
ok(r3["cambiados"] == 1, f"cambiar el contenido de un modelo sube su versión ({r3})")
ok(fila("SELECT version FROM modelos WHERE id = %s", S)[0] == 2, "la escena sube a la versión 2")
with bd.conexion() as c:
    deps = {f[0]: f[1] for f in c.execute("SELECT requiere, veces FROM modelo_requiere WHERE modelo = %s", (S,))}
ok(deps == {A: 2, B: 1, N: 1, C: 1}, f"las dependencias de la escena son planas y transitivas ({deps})")
# fichas con edición limitada
for cod_, ed in ((B, 3), (L, 1)):
    with bd.conexion() as c:
        c.execute("UPDATE modelos SET edicion = %s WHERE id = %s", (ed, cod_))

print("— catálogo público")
anon = cliente()
r = anon.get("/api/mercado", params={"tipo": "scene"})
ok(r.status_code == 200 and any(i["id"] == S for i in r.json()["items"]), "el catálogo se ve sin cuenta")
ok(all("datos" not in i for i in r.json()["items"]), "el catálogo no entrega el contenido")
ok(anon.get("/api/mercado", params={"tipo": "mal"}).status_code == 422, "un tipo desconocido da 422")
f = anon.get(f"/api/mercado/{S}").json()
ok({d["id"] for d in f["requiere"]} == {A, B, N, C} and not any(d["tengo"] for d in f["requiere"]), "la ficha lista las dependencias y que no las tiene")
ok(anon.post("/api/yo/obtener", json={"modelo": A}).status_code == 401, "obtener exige sesión")
ok(anon.get("/api/yo/coleccion").status_code == 401 and anon.get(f"/api/yo/modelo/{A}/datos").status_code == 401, "colección y contenido exigen sesión")
ok(anon.get("/api/mercado", params={"q": "Pieza A " + SUF}).json()["items"][0]["id"] == A, "la búsqueda por nombre funciona")

print("— obtener")
ua, ub, uc, ud = (crear(f"ma{SUF}"), crear(f"mb{SUF}"), crear(f"mc{SUF}"), crear(f"md{SUF}"))
sin = crear(f"mx{SUF}", confirmar=False)
ok(sin.post("/api/yo/obtener", json={"modelo": A}).status_code == 403, "sin correo confirmado no se obtiene")
ok(ua.post("/api/yo/obtener", json={"modelo": "PIE-ZZZZZZ"}).status_code == 404, "un modelo que no existe da 404")
ok(ua.post("/api/yo/obtener", json={"modelo": "basura"}).status_code == 422, "un código mal formado da 422")
r = ua.post("/api/yo/obtener", json={"modelo": A})
e1 = r.json()
ok(r.status_code == 200 and e1["ya"] is False and e1["ejemplar"]["serie"] > 0, f"A obtiene la pieza A (serie {e1['ejemplar']['serie']})")
r = ua.post("/api/yo/obtener", json={"modelo": A}).json()
ok(r["ya"] is True and r["ejemplar"]["serie"] == e1["ejemplar"]["serie"], "obtener otra vez es idempotente: mismo ejemplar")
ok(fila("SELECT count(*) FROM ejemplares WHERE modelo = %s", A)[0] == 1, "no se imprimió un segundo ejemplar")
col = ua.get("/api/yo/coleccion").json()["items"]
ok([i["id"] for i in col] == [A] and col[0]["serie"] == e1["ejemplar"]["serie"], "la colección de A solo tiene lo suyo, con su serie")
ok(ub.get("/api/yo/coleccion").json()["items"] == [], "B no ve nada en su colección")
ok(ua.get(f"/api/yo/modelo/{A}/datos").json()["name"] == "Pieza A " + SUF, "A recibe el contenido de lo que tiene")
ok(ub.get(f"/api/yo/modelo/{A}/datos").status_code == 403, "B no recibe el contenido de lo que no tiene")
ok(ua.get(f"/api/yo/modelo/{B}/datos").status_code == 403, "A no recibe el contenido de lo que no tiene")
ok(ua.get(f"/api/mercado/{A}").json()["tengo"] is True and anon.get(f"/api/mercado/{A}").json()["tengo"] is False, "«tengo» depende de la sesión")

print("— composiciones: se imprimen las dependencias que faltan")
r = ub.post("/api/yo/obtener", json={"modelo": S}).json()
ok(set(r["impresos"]) == {A, B, N, C} and r["faltan"] == [], f"B obtiene la escena y se le imprimen sus 4 dependencias ({r['impresos']})")
cb = {i["id"]: i for i in ub.get("/api/yo/coleccion").json()["items"]}
ok(set(cb) == {S, A, B, N, C}, "B tiene ahora la escena y las 4 piezas")
ok(cb[A]["origen"] == "paquete" and cb[S]["origen"] == "obtenido", "las dependencias van como «paquete» y la escena como «obtenido»")
ok(cb[B]["edicion_n"] in (1, 2, 3) and cb[A]["edicion_n"] is None, "la tirada limitada numera su ejemplar y la ilimitada no")
ok(ub.post("/api/yo/obtener", json={"modelo": S}).json()["ya"] is True, "obtener la escena otra vez no imprime nada nuevo")
ok(fila("SELECT count(*) FROM ejemplares WHERE propietario = %s", servidor.dueno_de(ub.get("/api/cuentas/yo").json()["codigo"]))[0] == 5, "B tiene exactamente 5 ejemplares")

print("— tiradas limitadas y atomicidad")
# L (edición 1) pide A. C-jugador obtiene L (la única), D no puede: 409 y no se le imprime A.
r = uc.post("/api/yo/obtener", json={"modelo": L})
ok(r.status_code == 200 and r.json()["ejemplar"]["edicion_n"] == 1, "la única unidad de la tirada se obtiene como 1/1")
r = ud.post("/api/yo/obtener", json={"modelo": L})
ok(r.status_code == 409, "una tirada agotada da 409")
ok(ud.get("/api/yo/coleccion").json()["items"] == [], "y no deja nada impreso a medias (ni la dependencia A)")
ok(anon.get(f"/api/mercado/{L}").json()["agotado"] is True, "la ficha marca la tirada como agotada")
# B se quedó con 1 de las 3 de la pieza B; D obtiene la escena: recibe la escena, A, N, C y la pieza B (2/3)
r = ud.post("/api/yo/obtener", json={"modelo": S}).json()
ok(B in r["impresos"] and r["faltan"] == [], "D obtiene la escena con la pieza limitada (2/3)")
# agotamos la tirada de B con una cuenta más: ya no se puede imprimir para quien venga
ue = crear(f"me{SUF}")
ue.post("/api/yo/obtener", json={"modelo": B})
ok(fila("SELECT impresos FROM modelos WHERE id = %s", B)[0] == 3, "la tirada de B llega a 3/3")
uf = crear(f"mf{SUF}")
r = uf.post("/api/yo/obtener", json={"modelo": S}).json()
ok(r["faltan"] == [B] and S == r["ejemplar"]["modelo"], "con la pieza agotada la escena se obtiene y la pieza queda en «faltan» (marcador)")
ok(B not in {i["id"] for i in uf.get("/api/yo/coleccion").json()["items"]}, "y la pieza agotada no se imprime")
ok(uf.post("/api/yo/obtener", json={"modelo": B}).status_code == 409, "pedir la pieza agotada directamente da 409")

print("— series únicas bajo carga")
carga = f"PIE-{SUF.upper().replace('0','A').replace('1','B').replace('O','P').replace('I','J').replace('L','M')}"[:10]
escribir(tmp, "piece", "carga", pieza("Carga " + SUF))
catalogo.importar(Path(tmp))
K = json.loads((Path(tmp) / "piece" / "carga.ficha.json").read_text(encoding="utf-8"))["codigo"]
with bd.conexion() as c:
    c.execute("UPDATE modelos SET edicion = 5 WHERE id = %s", (K,))
jugadores = [crear(f"mk{i}{SUF}") for i in range(10)]
res = []
def pedir(cl):
    res.append(cl.post("/api/yo/obtener", json={"modelo": K}).status_code)
hilos = [threading.Thread(target=pedir, args=(cl,)) for cl in jugadores]
[h.start() for h in hilos]; [h.join() for h in hilos]
with bd.conexion() as c:
    ns = sorted(f[0] for f in c.execute("SELECT edicion_n FROM ejemplares WHERE modelo = %s", (K,)))
    series = [f[0] for f in c.execute("SELECT serie FROM ejemplares WHERE modelo = %s", (K,))]
ok(res.count(200) == 5 and res.count(409) == 5, f"10 jugadores a la vez, tirada de 5: 5 obtienen y 5 reciben 409 ({sorted(res)})")
ok(ns == [1, 2, 3, 4, 5] and len(set(series)) == 5, f"los números de tirada son 1..5 sin repetir ({ns}) y las series son distintas")
ok(fila("SELECT impresos FROM modelos WHERE id = %s", K)[0] == 5, "el contador de la tirada no pasa de 5")

print("— administrador")
adm = crear(f"ad{SUF}")
ok(adm.post("/api/yo/obtener", json={"modelo": K}).status_code == 409, "antes de serlo, el administrador tampoco puede con una tirada agotada")
ok(catalogo.conceder_admin(f"ad{SUF}") and not catalogo.conceder_admin("no-existe-" + SUF), "el papel se concede por consola y solo a cuentas que existen")
r = adm.post("/api/yo/obtener", json={"modelo": K})
ok(r.status_code == 200 and r.json()["ejemplar"]["edicion_n"] is None, "el administrador imprime aunque la tirada esté agotada")
ok(fila("SELECT origen FROM ejemplares WHERE serie = %s", r.json()["ejemplar"]["serie"])[0] == "admin" and fila("SELECT impresos FROM modelos WHERE id = %s", K)[0] == 5,
   "queda como origen «admin» y no gasta la tirada")
ok(adm.get(f"/api/yo/modelo/{K}/datos").status_code == 200, "y recibe el contenido de lo que imprimió")
ok(ua.post("/api/yo/obtener", json={"modelo": K}).status_code == 409, "un jugador normal sigue sin poder")
with bd.conexion() as c:
    c.execute("UPDATE modelos SET precio = 5 WHERE id = %s", (C,))
ok(crear(f"mh{SUF}").post("/api/yo/obtener", json={"modelo": C}).status_code == 402, "con precio, un jugador recibe 402 (el cobro llega en M4)")
ok(adm.post("/api/yo/obtener", json={"modelo": C}).status_code == 200, "el administrador no paga")
with bd.conexion() as c:
    c.execute("UPDATE modelos SET precio = 0 WHERE id = %s", (C,))

print("— retirar un modelo")
with bd.conexion() as c:
    c.execute("UPDATE modelos SET estado = 'retirado' WHERE id = %s", (A,))
ok(anon.get(f"/api/mercado/{A}").status_code == 404 and A not in {i["id"] for i in anon.get("/api/mercado").json()["items"]}, "un modelo retirado sale del catálogo")
ok(ua.get(f"/api/yo/modelo/{A}/datos").status_code == 200 and [i["id"] for i in ua.get("/api/yo/coleccion").json()["items"]] == [A], "quien ya lo tiene lo conserva y lo sigue usando")
ok(crear(f"mg{SUF}").post("/api/yo/obtener", json={"modelo": A}).status_code == 404, "pero nadie nuevo lo obtiene")

print("— guardar lo propio en la cuenta")
pz = {"v": 2, "type": "piece", "name": "Mía", "items": []}
ok(anon.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "Mía", "datos": pz}).status_code == 401, "guardar exige sesión")
ok(sin.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "Mía", "datos": pz}).status_code == 403, "y el correo confirmado")
ok(ua.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "Mía", "datos": {**pz, "type": "scene"}}).status_code == 422, "el `type` del contenido tiene que ser el del tipo")
ok(ua.post("/api/yo/guardar", json={"tipo": "avatar", "nombre": "Av", "datos": {"v": 2, "type": "piece"}}).status_code == 422, "un avatar no lleva `type`")
ok(ua.post("/api/yo/guardar", json={"tipo": "mal", "nombre": "Mía", "datos": pz}).status_code == 422, "un tipo desconocido da 422")
ok(ua.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "  ", "datos": pz}).status_code == 422, "un nombre vacío da 422")
ok(ua.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "Mía", "datos": {"type": "piece"}}).status_code == 422, "sin versión `v` da 422")
r = ua.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "Mía " + SUF, "datos": pz})
mio = r.json()["id"]
ok(r.status_code == 200 and r.json()["nuevo"] is True and mercado.CODIGO.match(mio), f"se guarda como modelo propio ({mio})")
col = {i["id"]: i for i in ua.get("/api/yo/coleccion", params={"tipo": "piece"}).json()["items"]}
ok(mio in col and col[mio]["propio"] is True and col[mio]["origen"] == "creado", "aparece en mi colección como «propio»")
ok(ua.get(f"/api/yo/modelo/{mio}/datos").json()["name"] == "Mía", "puedo abrirlo")
r = ua.post("/api/yo/guardar", json={"tipo": "piece", "nombre": "mía " + SUF, "datos": {**pz, "name": "Mía 2"}})
ok(r.json() == {"id": mio, "nuevo": False} and ua.get(f"/api/yo/modelo/{mio}/datos").json()["name"] == "Mía 2", "guardar con el mismo nombre sustituye el contenido")
ok(fila("SELECT version FROM modelos WHERE id = %s", mio)[0] == 2, "y sube la versión")
ok(ub.get(f"/api/yo/modelo/{mio}/datos").status_code == 403 and mio not in {i["id"] for i in ub.get("/api/yo/coleccion").json()["items"]}, "otro jugador no lo ve ni lo abre")
ok(anon.get(f"/api/mercado/{mio}").status_code == 404 and ub.post("/api/yo/obtener", json={"modelo": mio}).status_code == 404, "no está en el catálogo ni se puede obtener")
for tp in ("posture", "sequence", "emotion", "script", "build-log", "outfit", "scene"):
    ok(ua.post("/api/yo/guardar", json={"tipo": tp, "nombre": "x " + tp, "datos": {"v": 1, "type": tp}}).status_code == 200, f"se puede guardar un «{tp}»")
ok(ub.delete(f"/api/yo/coleccion/{mio}").status_code == 404, "otro jugador no puede borrarlo")
ok(ua.delete(f"/api/yo/coleccion/{A}").status_code == 404, "lo obtenido del mercado no se borra por aquí")
ok(ua.delete(f"/api/yo/coleccion/{mio}").status_code == 200 and ua.get(f"/api/yo/modelo/{mio}/datos").status_code == 403, "el dueño lo borra y desaparece")
ok(fila("SELECT count(*) FROM ejemplares WHERE modelo = %s", mio)[0] == 0, "sin dejar ejemplares sueltos")

print("— bajar lo de la nube a archivos (exportar)")
r = ua.post("/api/yo/guardar", json={"tipo": "scene", "nombre": "Para bajar " + SUF, "datos": {"v": 1, "type": "scene", "name": "Bajar", "objects": []}})
bj = r.json()["id"]
dest = Path(tempfile.mkdtemp())
with bd.conexion() as c:
    ms = catalogo.modelos_de(c, modelo=bj)
ok(len(ms) == 1 and ms[0]["estado"] == "borrador", "se encuentra el borrador por su código")
hechos = catalogo.escribir_modelos(ms, dest)
ok(hechos and (dest / "scene").is_dir() and len(list((dest / "scene").glob("*.json"))) == 2, f"se escriben el contenido y la ficha ({hechos})")
ficha_b = json.loads(next((dest / "scene").glob("*.ficha.json")).read_text(encoding="utf-8"))
ok(ficha_b["codigo"] == bj and ficha_b["nombre"] == "Para bajar " + SUF, "la ficha conserva el código y el nombre")
ok(json.loads(next(p for p in (dest / "scene").glob("*.json") if not p.name.endswith(".ficha.json")).read_text(encoding="utf-8"))["name"] == "Bajar", "y el contenido es el guardado")
with bd.conexion() as c:
    ms2 = catalogo.modelos_de(c, cuenta=ua.get("/api/cuentas/yo").json()["codigo"], tipo="scene")
ok(any(m["id"] == bj for m in ms2), "también se puede pedir todo lo de una cuenta por su código")
# el mismo nombre con otro código no pisa el archivo
otro = {**ms[0], "id": "ESC-AAAAAA"}
h2 = catalogo.escribir_modelos([otro], dest)
ok(h2[0] != hechos[0] and len(list((dest / "scene").glob("*.json"))) == 4, "un modelo distinto con el mismo nombre no sobrescribe el anterior")
# volver a importar lo bajado (en la misma base) lo publica con el mismo código, sin duplicarlo
(dest / "scene" / (h2[0].split("/")[1])).unlink(); (dest / "scene" / (h2[0].split("/")[1].replace(".json", ".ficha.json"))).unlink()
r = catalogo.importar(dest)
ok(r["nuevos"] == 0 and fila("SELECT estado FROM modelos WHERE id = %s", bj)[0] == "publicado", f"importar lo bajado lo publica con el mismo código, sin duplicarlo ({r})")
with bd.conexion() as c:
    c.execute("DELETE FROM modelos WHERE id = 'ESC-AAAAAA'")

print("— limpieza")
with bd.conexion() as c:
    ids = [A, B, C, N, S, L, K, AV]
    ids.append(bj)
    mios = [f[0] for f in c.execute("SELECT id FROM modelos WHERE estado = 'borrador' AND autor IN (SELECT lower(codigo) FROM cuentas WHERE lower(nombre) ~ %s)", (f"^(m[a-z]|mk[0-9]|ad){SUF}$",))]
    c.execute("DELETE FROM ejemplares WHERE modelo = ANY(%s)", (mios,))
    c.execute("DELETE FROM modelos WHERE id = ANY(%s)", (mios,))
    c.execute("DELETE FROM ejemplares WHERE modelo = ANY(%s)", (ids,))
    c.execute("DELETE FROM modelo_requiere WHERE modelo = ANY(%s)", (ids,))
    c.execute("DELETE FROM modelos WHERE id = ANY(%s)", (ids,))
    c.execute("DELETE FROM cuentas WHERE lower(nombre) ~ %s", (f"^(m[a-z]|mk[0-9]|ad){SUF}$",))
bd.cerrar()
print("\nTODO BIEN" if not fallos else f"\n{len(fallos)} FALLOS")
sys.exit(1 if fallos else 0)
