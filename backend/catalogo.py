"""
Importador del catálogo del mercado (M0, docs/transversal/mercado.md §8) y concesión del papel de administrador.

El catálogo de ejemplo vive en `catalogo/<tipo>/<nombre>.json` (tipo = avatar | outfit | piece | scene) con una ficha al lado, `<nombre>.ficha.json`:
    { "codigo": "PIE-8F3K2A", "nombre": "…", "descripcion": "…", "etiquetas": ["…"], "autor": "sistema",
      "edicion": null, "composable": true, "precio": 0 }
Si falta la ficha o su código, el importador los crea y los escribe (el código no cambia nunca después). El mismo importador sirve contra la
base local y contra la del VPS: es una herramienta del operador, no una función de la aplicación.

    python -m backend.catalogo importar [carpeta]      # por defecto «catalogo/» junto a backend/
    python -m backend.catalogo admin <nombre>          # concede el papel de administrador a una cuenta (imprime cualquier modelo gratis)
    python -m backend.catalogo exportar <cuenta|código de modelo> [tipo] [carpeta]
                                                       # BAJA a catalogo/ lo que una cuenta guardó en la nube (o un modelo) como .json + ficha
La aplicación de administración (`admin/`, pestaña «Creaciones») hace lo mismo contra la base del VPS por el túnel SSH.
Usa AVATAR3D_BD como el servidor.
"""
import json
import re
import sys
import time
from pathlib import Path

import psycopg.types.json

try:
    from . import bd, mercado
except ImportError:
    import bd
    import mercado

RAIZ = Path(__file__).resolve().parent.parent / "catalogo"


def _leer(p: Path):
    return json.loads(p.read_text(encoding="utf-8-sig"))


def _escribir_ficha(p: Path, ficha: dict) -> None:
    p.write_text(json.dumps(ficha, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def leer_carpeta(carpeta: Path) -> list[dict]:
    """Los modelos de la carpeta, con su ficha completa (se crea y se escribe la que falte). Los códigos son únicos."""
    modelos, usados = [], set()
    pendientes = []
    for tipo in mercado.TIPOS:
        for p in sorted((carpeta / tipo).glob("*.json")) if (carpeta / tipo).is_dir() else []:
            if p.name.endswith(".ficha.json"):
                continue
            fp = p.with_name(p.stem + ".ficha.json")
            ficha = _leer(fp) if fp.exists() else {}
            datos = _leer(p)
            cod = ficha.get("codigo")
            if cod is not None and not mercado.CODIGO.match(cod):
                raise SystemExit(f"{fp}: código no válido «{cod}»")
            if cod:
                if cod in usados:
                    raise SystemExit(f"{fp}: el código {cod} está repetido")
                usados.add(cod)
            pendientes.append((tipo, p, fp, ficha, datos))
    for tipo, p, fp, ficha, datos in pendientes:
        if not ficha.get("codigo"):
            while True:
                cod = mercado.codigo_nuevo(tipo)
                if cod not in usados:
                    break
            usados.add(cod)
            ficha["codigo"] = cod
        nombre = ficha.get("nombre") or (datos.get("name") if isinstance(datos, dict) else None) or p.stem
        ficha = {"codigo": ficha["codigo"], "nombre": nombre, "descripcion": ficha.get("descripcion", ""), "etiquetas": ficha.get("etiquetas", []),
                 "autor": ficha.get("autor", "sistema"), "edicion": ficha.get("edicion"), "composable": ficha.get("composable", True),
                 "precio": ficha.get("precio", 0)}
        if not fp.exists() or _leer(fp) != ficha:
            _escribir_ficha(fp, ficha)
        modelos.append({**ficha, "tipo": tipo, "datos": datos, "archivo": str(p)})
    return modelos


def importar(carpeta: Path = RAIZ) -> dict:
    """Carga el catálogo en la base (idempotente): crea los modelos nuevos, actualiza los cambiados (sube `version` si cambia el contenido) y
    recalcula las dependencias. Falla sin tocar nada si una dependencia no existe o hay un ciclo."""
    modelos = leer_carpeta(carpeta)
    with bd.conexion() as c:
        existentes = {f[0] for f in c.execute("SELECT id FROM modelos")}
        ids = {m["codigo"] for m in modelos}
        directas = {m["codigo"]: mercado.dependencias_directas(m["datos"]) for m in modelos}
        for cod, deps in directas.items():
            for d in deps:
                if d not in ids and d not in existentes:
                    raise SystemExit(f"{cod} nombra a {d}, que no existe en el catálogo")
        try:
            # las dependencias de lo ya importado también cuentan para detectar ciclos
            previas = {}
            for a, b, v in c.execute("SELECT modelo, requiere, veces FROM modelo_requiere"):
                if a not in directas:
                    previas.setdefault(a, {})[b] = v
            planas = mercado.resolver({**{k: dict(v) for k, v in previas.items()}, **{k: dict(v) for k, v in directas.items()}})
        except ValueError as e:
            raise SystemExit(str(e))
        nuevos = cambiados = 0
        ahora = int(time.time())
        with c.transaction():
            for m in modelos:
                antes = c.execute("SELECT datos, version FROM modelos WHERE id = %s", (m["codigo"],)).fetchone()
                if antes is None:
                    c.execute("INSERT INTO modelos (id, tipo, nombre, descripcion, etiquetas, autor, datos, edicion, composable, precio, publicado) "
                              "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                              (m["codigo"], m["tipo"], m["nombre"], m["descripcion"], m["etiquetas"], m["autor"], psycopg.types.json.Jsonb(m["datos"]),
                               m["edicion"], m["composable"], m["precio"], ahora))
                    nuevos += 1
                else:
                    sube = 1 if antes[0] != m["datos"] else 0
                    cambiados += sube
                    c.execute("UPDATE modelos SET nombre = %s, descripcion = %s, etiquetas = %s, datos = %s, edicion = %s, composable = %s, precio = %s, "
                              "version = version + %s, estado = 'publicado' WHERE id = %s",
                              (m["nombre"], m["descripcion"], m["etiquetas"], psycopg.types.json.Jsonb(m["datos"]), m["edicion"], m["composable"],
                               m["precio"], sube, m["codigo"]))
            c.execute("DELETE FROM modelo_requiere WHERE modelo = ANY(%s)", (list(ids),))
            for cod in ids:
                for dep, veces in planas.get(cod, {}).items():
                    c.execute("INSERT INTO modelo_requiere (modelo, requiere, veces) VALUES (%s, %s, %s)", (cod, dep, veces))
    return {"modelos": len(modelos), "nuevos": nuevos, "cambiados": cambiados}


def _slug(nombre: str) -> str:
    base = re.sub(r"[^A-Za-z0-9áéíóúñÁÉÍÓÚÑ._-]+", "_", nombre.strip()).strip("._") or "modelo"
    return base[:60]


def modelos_de(c, cuenta: str | None = None, modelo: str | None = None, tipo: str | None = None, estados=("borrador", "publicado")) -> list[dict]:
    """Los modelos que cumplen el filtro, con su contenido: de una cuenta (nombre o código `J-…`), uno por código, y/o de un tipo."""
    donde, p = ["m.estado = ANY(%s)"], [list(estados)]
    if modelo:
        donde.append("m.id = %s"); p.append(modelo)
    if cuenta:
        donde.append("m.autor = (SELECT lower(codigo) FROM cuentas WHERE lower(nombre) = lower(%s) OR lower(codigo) = lower(%s) LIMIT 1)"); p += [cuenta, cuenta]
    if tipo:
        donde.append("m.tipo = %s"); p.append(tipo)
    filas = c.execute("SELECT m.id, m.tipo, m.version, m.nombre, m.descripcion, m.etiquetas, m.autor, m.datos, m.edicion, m.composable, m.precio, m.estado "
                      f"FROM modelos m WHERE {' AND '.join(donde)} ORDER BY m.tipo, m.nombre, m.id", p).fetchall()
    return [dict(zip(("id", "tipo", "version", "nombre", "descripcion", "etiquetas", "autor", "datos", "edicion", "composable", "precio", "estado"), f)) for f in filas]


def escribir_modelos(modelos: list[dict], carpeta: Path = RAIZ) -> list[str]:
    """Escribe cada modelo como `<carpeta>/<tipo>/<nombre>.json` con su ficha al lado, **con el mismo código** (volver a importarlo lo actualiza,
    no lo duplica). Un archivo que ya tenía ese código se sobrescribe; si el nombre lo usa otro código, se le añade el código al nombre."""
    hechos = []
    for m in modelos:
        d = carpeta / m["tipo"]
        d.mkdir(parents=True, exist_ok=True)
        base = _slug(m["nombre"])
        fp = d / f"{base}.ficha.json"
        if fp.exists() and _leer(fp).get("codigo") != m["id"]:
            base = f"{base}_{m['id']}"
            fp = d / f"{base}.ficha.json"
        (d / f"{base}.json").write_text(json.dumps(m["datos"], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        _escribir_ficha(fp, {"codigo": m["id"], "nombre": m["nombre"], "descripcion": m["descripcion"], "etiquetas": list(m["etiquetas"] or []),
                             "autor": m["autor"], "edicion": m["edicion"], "composable": m["composable"], "precio": m["precio"]})
        hechos.append(f"{m['tipo']}/{base}.json")
    return hechos


def conceder_admin(nombre: str) -> bool:
    with bd.conexion() as c:
        return c.execute("UPDATE cuentas SET papel = 'admin' WHERE lower(nombre) = lower(%s) RETURNING id", (nombre,)).fetchone() is not None


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    orden = sys.argv[1] if len(sys.argv) > 1 else ""
    if orden == "importar":
        print(importar(Path(sys.argv[2]) if len(sys.argv) > 2 else RAIZ))
    elif orden == "exportar" and 3 <= len(sys.argv) <= 5:
        quien = sys.argv[2]
        es_modelo = bool(mercado.CODIGO.match(quien.upper()))
        with bd.conexion() as c:
            ms = modelos_de(c, cuenta=None if es_modelo else quien, modelo=quien.upper() if es_modelo else None, tipo=sys.argv[3] if len(sys.argv) > 3 else None)
        for f in escribir_modelos(ms, Path(sys.argv[4]) if len(sys.argv) > 4 else RAIZ):
            print("  ", f)
        print(f"{len(ms)} modelos escritos")
    elif orden == "admin" and len(sys.argv) == 3:
        print("papel concedido" if conceder_admin(sys.argv[2]) else "no existe esa cuenta")
    else:
        raise SystemExit(__doc__)
    bd.cerrar()
