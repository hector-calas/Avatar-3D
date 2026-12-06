"""Registros de construcción de las escenas que NO salen del generador (hechas a mano en la aplicación).

Uso:  python tools/escenarios/registros_de_escenas.py            # todas las que no tengan ya registro
      python tools/escenarios/registros_de_escenas.py --todas    # también rehace las que ya lo tienen
Lee cada Escena/**/*.json (con 3 objetos o más) y escribe Registros/<nombre>.json con sus objetos (y piezas) en el orden en que están en
la lista, que es el orden en que se crearon. Las escenas del generador ya tienen el suyo (construir.py --registros).
"""
import json, pathlib, sys
AQUI = pathlib.Path(__file__).parent
sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
from lib import RAIZ, escribir_registro

rehacer = '--todas' in sys.argv
vistos, n = {}, 0
for f in sorted((RAIZ / 'Escena').rglob('*.json')):
    try: esc = json.loads(f.read_text(encoding='utf8'))
    except Exception as ex: print(f'SALTA {f.relative_to(RAIZ)}: no se pudo leer ({ex})'); continue
    objs = esc.get('objects') if isinstance(esc, dict) else None
    if esc.get('type') != 'scene' or not objs or len(objs) < 3: print(f'SALTA {f.relative_to(RAIZ)}: menos de 3 objetos (un registro de uno o dos pasos no enseña nada)'); continue
    if f.stem in vistos: print(f'SALTA {f.relative_to(RAIZ)}: el nombre «{f.stem}» ya lo usa {vistos[f.stem]}'); continue
    vistos[f.stem] = f.relative_to(RAIZ)
    if (RAIZ / 'Registros' / f'{f.stem}.json').exists() and not rehacer: continue
    out = escribir_registro(f.stem, objs)
    n += 1
    print(f'OK   {f.relative_to(RAIZ)}: {len(objs)} pasos → {out.relative_to(RAIZ)}')
# Piezas guardadas (Piezas/*.json): se construye pieza a pieza (cada objeto de la pieza es un paso), colocada a 16 de distancia
# del centro como en las escenas. Se escribe como Registros/pieza_<nombre>.json.
for f in sorted((RAIZ / 'Piezas').glob('*.json')):
    try: pz = json.loads(f.read_text(encoding='utf8'))
    except Exception as ex: print(f'SALTA {f.relative_to(RAIZ)}: no se pudo leer ({ex})'); continue
    items = pz.get('items') if isinstance(pz, dict) and pz.get('type') == 'piece' else None
    if not items or len(items) < 3: print(f'SALTA {f.relative_to(RAIZ)}: no es una pieza con 3 objetos o más'); continue
    nombre = 'pieza_' + f.stem.lower()
    if (RAIZ / 'Registros' / f'{nombre}.json').exists() and not rehacer: continue
    out = escribir_registro(nombre, [{**o, 'y': round(o['y'] + 16, 2)} for o in items])
    n += 1
    print(f'OK   {f.relative_to(RAIZ)}: {len(items)} pasos → {out.relative_to(RAIZ)}')
print(f'\n{n} registros escritos')
