"""Genera las escenas de tools/escenarios/escenas/*.py en Escena/<carpeta>/<nombre>.json.

Uso:  python tools/escenarios/construir.py            # todas
      python tools/escenarios/construir.py bosque ring_combate
      python tools/escenarios/construir.py --registros   # SOLO los registros de construcción (Registros/<nombre>.json), sin tocar las escenas
Cada módulo de escenas/ define `crear()` que devuelve una `Escena` (lib.py). Escribe solo las que pasan la
validación (rangos, 100 objetos como máximo y espacio central libre) y resume lo que falla.
"""
import importlib.util, json, pathlib, sys
AQUI = pathlib.Path(__file__).parent
sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
solo_reg = '--registros' in sys.argv
nombres = [a for a in sys.argv[1:] if not a.startswith('--')]
ok = malas = 0
for f in sorted((AQUI / 'escenas').glob('*.py')):
    if nombres and f.stem not in nombres: continue
    spec = importlib.util.spec_from_file_location(f.stem, f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    e = m.crear()
    if solo_reg:   # solo el registro; avisa si la escena guardada ya no coincide con lo que genera el script
        if not e.validar(): malas += 1; print(f'FALLA {e.carpeta}/{e.nombre}'); continue
        ruta = pathlib.Path(e.guardar_registro()); ok += 1
        viejo = AQUI.parents[1] / 'Escena' / e.carpeta / f'{e.nombre}.json'
        igual = viejo.exists() and json.loads(viejo.read_text(encoding='utf8')).get('objects') == e.a_dict()['objects']
        print(f'OK   {e.carpeta}/{e.nombre}: {len(e.objetos)} objetos' + ('' if igual else '  [¡la escena guardada difiere de lo que genera el script!]'))
        continue
    if e.validar():
        ruta = e.guardar(); ok += 1
        if e.registro: print(f'     registro de construcción: {e.guardar_registro().relative_to(ruta.parents[2])}')
        print(f'OK   {e.carpeta}/{e.nombre}: {len(e.objetos)} objetos' + (f'  [{len(e.avisos)} aviso(s): ' + '; '.join(e.avisos[:3]) + ']' if e.avisos else ''))
    else:
        malas += 1
        print(f'FALLA {e.carpeta}/{e.nombre}: {len(e.objetos)} objetos'); [print('      -', x) for x in (e.errores[:8] + (['…'] if len(e.errores) > 8 else []))]
print(f'\n{ok} escenas escritas, {malas} con errores')
sys.exit(1 if malas else 0)
