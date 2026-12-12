"""
Copia los ejemplos que viven en las carpetas del proyecto (Avatars/, Piezas/, Escena/, ropa/, Postura y posicion/, Registros/) a `catalogo/<tipo>/` con su ficha, para que el
importador del mercado (`python -m backend.catalogo importar`) los cargue. No borra ni mueve nada de las carpetas de origen (las herramientas
de generación siguen escribiendo allí). Idempotente: no pisa un archivo de catalogo/ ya copiado ni toca su ficha (el código no cambia).
Spec: docs/transversal/mercado.md §8.

    python tools/mercado/migrar_carpetas.py
"""
import json
import shutil
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
RAIZ = Path(__file__).resolve().parents[2]
ORIGENES = [("Avatars", "avatar"), ("Piezas", "piece"), ("Escena", "scene"), ("ropa", "outfit"), ("Postura y posicion", None), ("Registros", "build-log")]   # None: el tipo sale del `type` del archivo
IGNORAR = {"composiciones"}                         # pruebas personales, no ejemplos


def slug(rel: Path) -> str:
    return "__".join(rel.with_suffix("").parts).replace(" ", "_")


def main():
    n = 0
    for carpeta, tipo0 in ORIGENES:
        for p in sorted((RAIZ / carpeta).rglob("*.json")):
            tipo = tipo0
            rel = p.relative_to(RAIZ / carpeta)
            if IGNORAR & set(rel.parts):
                continue
            try:
                datos = json.loads(p.read_text(encoding="utf-8-sig"))
            except ValueError:
                print("  salta (no es JSON):", p)
                continue
            if tipo is None:
                tipo = datos.get("type") if isinstance(datos, dict) else None
                if tipo not in ("posture", "sequence"):
                    print("  salta (ni postura ni secuencia):", rel)
                    continue
            real = tipo
            if tipo == "scene" and datos.get("type") != "scene":
                print("  salta (no es una escena):", rel)
                continue
            destino = RAIZ / "catalogo" / real / (slug(rel) + ".json")
            if destino.exists():
                continue
            destino.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(p, destino)
            n += 1
    print(f"{n} archivos copiados a catalogo/")


main()
