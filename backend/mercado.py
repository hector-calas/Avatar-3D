"""
Mercado: modelos, ejemplares con número de serie y dependencias — M0 de docs/transversal/mercado.md.

· Un **modelo** es un diseño publicado con su código (`PIE-8F3K2A`); un **ejemplar** es la copia impresa a nombre de un jugador, con número de serie.
· Todos ven el catálogo (la ficha); **solo quien tiene un ejemplar recibe el contenido** (`/api/yo/modelo/{id}/datos`).
· Una composición (escena, pieza, avatar con ropa) **nombra** los modelos que usa con `{"modelo": "PIE-…"}` dentro de sus datos; el servidor calcula
  la lista plana y transitiva (`resolver`) y al obtener la composición imprime, en la misma transacción, los ejemplares que le faltan al jugador.
· El servidor decide propietario, serie y número de la tirada; el cliente nunca los manda. El administrador (`cuentas.papel = 'admin'`) imprime
  cualquier modelo gratis y sin gastar la tirada (`origen = 'admin'`); por lo demás es un jugador.
· Se registra en la aplicación con `registrar(app, h)` (como `mundos.py`); `imprimir`, `obtener` y `resolver` los usa también el importador (`catalogo.py`).
"""
import json
import re
import secrets
import time
from collections import Counter

import psycopg.errors
import psycopg.types.json
from fastapi import HTTPException, Request

TIPOS = ("avatar", "outfit", "piece", "scene", "posture", "sequence", "build-log")       # los que pueden estar en el catálogo
PROPIOS = TIPOS + ("emotion", "script")                                                   # lo que un jugador guarda en su cuenta (emociones y guiones aún no se publican)
PREFIJO = {"avatar": "AVA", "outfit": "VES", "piece": "PIE", "scene": "ESC", "posture": "POS", "sequence": "SEC", "build-log": "REG", "emotion": "EMO", "script": "GUI"}
MAX_PROPIOS = 300                      # modelos propios por cuenta
MAX_DATOS = 4_000_000                  # bytes de un modelo propio (como un mundo)
ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
CODIGO = re.compile(r"^(AVA|VES|PIE|ESC|POS|SEC|REG|EMO|GUI)-[A-HJKMNP-Z2-9]{6}$")
MAX_DEPENDENCIAS = 200
PAGINA = 48


def codigo_nuevo(tipo: str) -> str:
    return PREFIJO[tipo] + "-" + "".join(secrets.choice(ALFABETO) for _ in range(6))


# ── dependencias ──
def dependencias_directas(datos) -> Counter:
    """Los modelos que nombra una composición: cada `{"modelo": "PIE-…"}` en cualquier parte de sus datos, con las veces que sale."""
    n: Counter = Counter()
    pila = [datos]
    while pila:
        v = pila.pop()
        if isinstance(v, dict):
            m = v.get("modelo")
            if isinstance(m, str) and CODIGO.match(m):
                n[m] += 1
            pila.extend(v.values())
        elif isinstance(v, list):
            pila.extend(v)
    return n


def resolver(directas: dict) -> dict:
    """De {modelo: Counter de dependencias directas} a {modelo: Counter plano y transitivo}. ValueError si hay un ciclo o más de 200 dependencias."""
    hechas: dict = {}
    en_curso: set = set()

    def plano(m):
        if m in hechas:
            return hechas[m]
        if m in en_curso:
            raise ValueError(f"ciclo de dependencias en {m}")
        en_curso.add(m)
        total: Counter = Counter()
        for d, veces in directas.get(m, {}).items():
            total[d] += veces
            for dd, vv in plano(d).items():
                total[dd] += vv * veces
        en_curso.discard(m)
        if len(total) > MAX_DEPENDENCIAS:
            raise ValueError(f"{m} tiene más de {MAX_DEPENDENCIAS} dependencias")
        hechas[m] = total
        return total

    return {m: plano(m) for m in directas}


# ── imprimir y obtener ──
def _imprimir(c, jugador: str, modelo: str, origen: str, admin: bool):
    """Imprime un ejemplar a nombre de `jugador`. Devuelve {serie, uid, modelo, edicion_n} o None si no se puede (agotado, retirado, sin existir)."""
    with c.transaction():                                  # punto de guarda: si falla, la cuenta de la tirada también se deshace
        m = c.execute("SELECT edicion, precio FROM modelos WHERE id = %s AND estado = 'publicado'", (modelo,)).fetchone()
        if not m:
            return None
        if m[1] > 0 and not admin:
            raise HTTPException(402, "Este modelo tiene precio (aún no hay forma de pagar)")
        edicion_n = None
        if not admin:
            f = c.execute("UPDATE modelos SET impresos = impresos + 1 WHERE id = %s AND (edicion IS NULL OR impresos < edicion) RETURNING impresos",
                          (modelo,)).fetchone()
            if not f:
                return None
            edicion_n = f[0] if m[0] is not None else None
        uid = "E-" + secrets.token_urlsafe(9)
        serie = c.execute("INSERT INTO ejemplares (uid, modelo, propietario, edicion_n, impreso, origen) VALUES (%s, %s, %s, %s, %s, %s) RETURNING serie",
                          (uid, modelo, jugador, edicion_n, int(time.time()), "admin" if admin else origen)).fetchone()[0]
    return {"serie": serie, "uid": uid, "modelo": modelo, "edicion_n": edicion_n}


def obtener(c, jugador: str, modelo: str, admin: bool = False) -> dict:
    """Atómico: imprime el modelo y las dependencias que le faltan al jugador, o no imprime nada.
    Devuelve {ya, ejemplar, impresos: [modelos de paquete], faltan: [modelos no disponibles]}. Las dependencias agotadas o retiradas no
    impiden obtener la composición: quedan en `faltan` (la aplicación las abre como marcadores)."""
    with c.transaction():
        c.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 1))", (jugador,))          # un jugador a la vez: sin carreras en «ya lo tiene»
        existe = c.execute("SELECT estado FROM modelos WHERE id = %s", (modelo,)).fetchone()
        if not existe or (existe[0] != "publicado" and not admin):
            raise HTTPException(404, "No existe ese modelo")
        tengo = {f[0] for f in c.execute("SELECT modelo FROM ejemplares WHERE propietario = %s", (jugador,))}
        impresos, faltan = [], []
        for dep in [f[0] for f in c.execute("SELECT requiere FROM modelo_requiere WHERE modelo = %s ORDER BY requiere", (modelo,))]:
            if dep in tengo:
                continue
            e = _imprimir(c, jugador, dep, "paquete", admin)
            (impresos if e else faltan).append(dep)
        if modelo in tengo:
            ejemplar = c.execute("SELECT serie, uid, modelo, edicion_n FROM ejemplares WHERE propietario = %s AND modelo = %s ORDER BY serie LIMIT 1",
                                 (jugador, modelo)).fetchone()
            return {"ya": True, "ejemplar": dict(zip(("serie", "uid", "modelo", "edicion_n"), ejemplar)), "impresos": impresos, "faltan": faltan}
        e = _imprimir(c, jugador, modelo, "obtenido", admin)
        if not e:
            raise HTTPException(409, "Agotado")             # deshace también las dependencias impresas arriba
        return {"ya": False, "ejemplar": e, "impresos": impresos, "faltan": faltan}


FICHA = "m.id, m.tipo, m.version, m.nombre, m.descripcion, m.etiquetas, m.autor, m.miniatura, m.edicion, m.impresos, m.composable, m.precio"
CAMPOS = ("id", "tipo", "version", "nombre", "descripcion", "etiquetas", "autor", "miniatura", "edicion", "impresos", "composable", "precio")


def _ficha(f) -> dict:
    d = dict(zip(CAMPOS, f))
    d["etiquetas"] = list(d["etiquetas"] or [])
    d["agotado"] = d["edicion"] is not None and d["impresos"] >= d["edicion"]
    return d


def validar_propio(tipo, nombre, datos):
    """Comprueba lo que un jugador guarda: tipo conocido, nombre razonable y un JSON de aplicación (`type` igual al tipo; el avatar no lleva `type`)."""
    if tipo not in PROPIOS:
        raise HTTPException(422, "tipo")
    if not isinstance(nombre, str) or not (1 <= len(nombre.strip()) <= 60) or re.search(r"[\x00-\x1f\x7f]", nombre):
        raise HTTPException(422, "nombre")
    if not isinstance(datos, dict) or isinstance(datos.get("v"), bool) or not isinstance(datos.get("v"), int):
        raise HTTPException(422, "datos")
    if tipo == "avatar":
        if "type" in datos:
            raise HTTPException(422, "datos")
    elif datos.get("type") != tipo:
        raise HTTPException(422, "datos")
    return nombre.strip()


def guardar_propio(c, jugador, tipo, nombre, datos) -> dict:
    """Guarda una creación del jugador como modelo `borrador` suyo con un ejemplar a su nombre. Con el mismo tipo y nombre sustituye el contenido
    (sube la versión), como al guardar otra vez un archivo."""
    with c.transaction():
        c.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 2))", (jugador,))
        f = c.execute("SELECT id FROM modelos WHERE autor = %s AND estado = 'borrador' AND tipo = %s AND lower(nombre) = lower(%s)", (jugador, tipo, nombre)).fetchone()
        if f:
            c.execute("UPDATE modelos SET datos = %s, version = version + 1, nombre = %s WHERE id = %s", (psycopg.types.json.Jsonb(datos), nombre, f[0]))
            return {"id": f[0], "nuevo": False}
        if c.execute("SELECT count(*) FROM modelos WHERE autor = %s AND estado = 'borrador'", (jugador,)).fetchone()[0] >= MAX_PROPIOS:
            raise HTTPException(409, "limite")
        ahora = int(time.time())
        for _ in range(8):
            cod = codigo_nuevo(tipo)
            try:
                with c.transaction():
                    c.execute("INSERT INTO modelos (id, tipo, nombre, autor, datos, composable, estado, publicado) VALUES (%s, %s, %s, %s, %s, TRUE, 'borrador', %s)",
                              (cod, tipo, nombre, jugador, psycopg.types.json.Jsonb(datos), ahora))
                break
            except psycopg.errors.UniqueViolation:
                continue
        else:
            raise HTTPException(500, "No se pudo crear el modelo")
        c.execute("INSERT INTO ejemplares (uid, modelo, propietario, edicion_n, impreso, origen) VALUES (%s, %s, %s, NULL, %s, 'creado')",
                  ("E-" + secrets.token_urlsafe(9), cod, jugador, ahora))
    return {"id": cod, "nuevo": True}


def registrar(app, h):
    bd = h.bd

    def cuenta_opcional(request):
        s = h.sesion(request)
        return (s, h.dueno_de(s["codigo"])) if s else (None, None)

    def jugador(request, escribe=False):
        s = h._exigir(request)
        if escribe and not s["verificado"]:
            raise HTTPException(403, "Confirma tu correo para obtener modelos")
        return s, h.dueno_de(s["codigo"])

    def es_admin(c, s) -> bool:
        f = c.execute("SELECT papel FROM cuentas WHERE id = %s", (s["id"],)).fetchone()
        return bool(f) and f[0] == "admin"

    @app.get("/api/mercado")
    def catalogo(request: Request, tipo: str = "", q: str = "", pagina: int = 0):
        if tipo and tipo not in TIPOS:
            raise HTTPException(422, "tipo")
        if not (0 <= pagina <= 10_000) or len(q) > 60:
            raise HTTPException(422, "pagina")
        _, yo = cuenta_opcional(request)
        donde, p = ["m.estado = 'publicado'"], []
        if tipo:
            donde.append("m.tipo = %s")
            p.append(tipo)
        if q.strip():
            donde.append("(m.nombre ILIKE %s OR %s ILIKE ANY(m.etiquetas))")
            p += ["%" + q.strip().replace("%", r"\%").replace("_", r"\_") + "%", q.strip()]
        with bd.conexion() as c:
            filas = c.execute(f"SELECT {FICHA} FROM modelos m WHERE {' AND '.join(donde)} ORDER BY m.tipo, m.nombre, m.id LIMIT %s OFFSET %s",
                              (*p, PAGINA + 1, pagina * PAGINA)).fetchall()
            suyos = {f[0] for f in c.execute("SELECT modelo FROM ejemplares WHERE propietario = %s", (yo,))} if yo else set()
        items = [{**_ficha(f), "tengo": f[0] in suyos} for f in filas[:PAGINA]]
        return {"items": items, "hay_mas": len(filas) > PAGINA}

    @app.get("/api/mercado/{modelo}")
    def ficha(modelo: str, request: Request):
        if not CODIGO.match(modelo):
            raise HTTPException(404, "No existe ese modelo")
        _, yo = cuenta_opcional(request)
        with bd.conexion() as c:
            f = c.execute(f"SELECT {FICHA} FROM modelos m WHERE m.id = %s AND m.estado = 'publicado'", (modelo,)).fetchone()
            if not f:
                raise HTTPException(404, "No existe ese modelo")
            suyos = {x[0] for x in c.execute("SELECT modelo FROM ejemplares WHERE propietario = %s", (yo,))} if yo else set()
            deps = c.execute("SELECT d.id, d.nombre, d.tipo, r.veces, d.estado, d.edicion, d.impresos FROM modelo_requiere r JOIN modelos d ON d.id = r.requiere "
                             "WHERE r.modelo = %s ORDER BY d.tipo, d.nombre", (modelo,)).fetchall()
        return {**_ficha(f), "tengo": modelo in suyos,
                "requiere": [{"id": d[0], "nombre": d[1], "tipo": d[2], "veces": d[3], "tengo": d[0] in suyos,
                              "disponible": d[4] == "publicado" and (d[5] is None or d[6] < d[5])} for d in deps]}

    @app.post("/api/yo/obtener")
    async def yo_obtener(request: Request):
        s, yo = jugador(request, escribe=True)
        d = await h._json(request)
        modelo = d.get("modelo")
        if not isinstance(modelo, str) or not CODIGO.match(modelo):
            raise HTTPException(422, "modelo")
        if not h._limite("obt:" + yo, 120, 3600):
            raise HTTPException(429, "Demasiadas peticiones")
        with bd.conexion() as c:
            return obtener(c, yo, modelo, admin=es_admin(c, s))

    @app.get("/api/yo/coleccion")
    def coleccion(request: Request, tipo: str = ""):
        _, yo = jugador(request)
        if tipo and tipo not in PROPIOS:
            raise HTTPException(422, "tipo")
        with bd.conexion() as c:
            filas = c.execute(f"SELECT {FICHA}, e.serie, e.edicion_n, e.origen FROM ejemplares e JOIN modelos m ON m.id = e.modelo "
                              "WHERE e.propietario = %s AND (%s = '' OR m.tipo = %s) ORDER BY m.tipo, m.nombre, e.serie", (yo, tipo, tipo)).fetchall()
        return {"items": [{**_ficha(f[:12]), "serie": f[12], "edicion_n": f[13], "origen": f[14], "tengo": True, "propio": f[6] == yo} for f in filas]}

    @app.post("/api/yo/guardar", status_code=200)
    async def yo_guardar(request: Request):
        """Guarda una creación del jugador en su cuenta (sustituye al «guardar archivo»). Cuerpo: { tipo, nombre, datos }."""
        _, yo = jugador(request, escribe=True)
        cuerpo = await request.body()
        if len(cuerpo) > MAX_DATOS + 4096:
            raise HTTPException(413, "Demasiado grande")
        try:
            d = json.loads(cuerpo)
        except ValueError:
            raise HTTPException(422, "JSON no válido")
        if not isinstance(d, dict):
            raise HTTPException(422, "JSON no válido")
        nombre = validar_propio(d.get("tipo"), d.get("nombre"), d.get("datos"))
        if len(json.dumps(d["datos"], ensure_ascii=False).encode("utf-8")) > MAX_DATOS:
            raise HTTPException(413, "Demasiado grande")
        if not h._limite("gua:" + yo, 600, 3600):
            raise HTTPException(429, "Demasiadas peticiones")
        with bd.conexion() as c:
            return guardar_propio(c, yo, d["tipo"], nombre, d["datos"])

    @app.delete("/api/yo/coleccion/{modelo}")
    def borrar_propio(modelo: str, request: Request):
        """Borra una creación propia (modelo borrador mío, sin ejemplares de nadie más). Lo obtenido del mercado no se borra: se traspasará (M3)."""
        _, yo = jugador(request)
        if not CODIGO.match(modelo):
            raise HTTPException(404, "No existe")
        with bd.conexion() as c:
            with c.transaction():
                f = c.execute("SELECT 1 FROM modelos WHERE id = %s AND autor = %s AND estado = 'borrador' AND NOT EXISTS "
                              "(SELECT 1 FROM ejemplares e WHERE e.modelo = modelos.id AND e.propietario <> %s)", (modelo, yo, yo)).fetchone()
                if not f:
                    raise HTTPException(404, "No existe")
                c.execute("DELETE FROM ejemplares WHERE modelo = %s", (modelo,))
                c.execute("DELETE FROM modelo_requiere WHERE modelo = %s OR requiere = %s", (modelo, modelo))
                c.execute("DELETE FROM modelos WHERE id = %s", (modelo,))
        return {"ok": True}

    @app.get("/api/yo/modelo/{modelo}/datos")
    def datos(modelo: str, request: Request):
        """El contenido de un modelo, solo si el jugador tiene un ejemplar (aunque el modelo se haya retirado después)."""
        _, yo = jugador(request)
        if not CODIGO.match(modelo):
            raise HTTPException(404, "No existe ese modelo")
        with bd.conexion() as c:
            f = c.execute("SELECT m.datos FROM modelos m WHERE m.id = %s AND EXISTS (SELECT 1 FROM ejemplares e WHERE e.modelo = m.id AND e.propietario = %s)",
                          (modelo, yo)).fetchone()
        if not f:
            raise HTTPException(403, "No tienes un ejemplar de este modelo")
        return f[0]
