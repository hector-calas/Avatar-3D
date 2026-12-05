"""Genera las escenas de tools/escenarios/escenas/*.py en Escena/<carpeta>/<nombre>.json.

Uso:  python tools/escenarios/construir.py            # todas
      python tools/escenarios/construir.py bosque ring_combate
Cada módulo de escenas/ define `crear()` que devuelve una `Escena` (lib.py). Escribe solo las que pasan la
validación (rangos, 100 objetos como máximo y espacio central libre) y resume lo que falla.
"""
import importlib.util, pathlib, sys
AQUI = pathlib.Path(__file__).parent
sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
nombres = sys.argv[1:]
ok = malas = 0
for f in sorted((AQUI / 'escenas').glob('*.py')):
    if nombres and f.stem not in nombres: continue
    spec = importlib.util.spec_from_file_location(f.stem, f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    e = m.crear()
    if e.validar():
        ruta = e.guardar(); ok += 1
        print(f'OK   {e.carpeta}/{e.nombre}: {len(e.objetos)} objetos' + (f'  [{len(e.avisos)} aviso(s): ' + '; '.join(e.avisos[:3]) + ']' if e.avisos else ''))
    else:
        malas += 1
        print(f'FALLA {e.carpeta}/{e.nombre}: {len(e.objetos)} objetos'); [print('      -', x) for x in (e.errores[:8] + (['…'] if len(e.errores) > 8 else []))]
print(f'\n{ok} escenas escritas, {malas} con errores')
sys.exit(1 if malas else 0)
