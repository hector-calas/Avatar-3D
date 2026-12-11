"""Datos de la kata para la página de inicio: una versión ligera de Escena/escena4_kata.json (73 kB → unos 18 kB).
Los cuatro avatares de la escena llevan la MISMA secuencia de 28 pasos, así que se guarda una sola vez (`kata`, en el formato de un
archivo de secuencia) y los avatares quedan sin ella; de cada paso se conserva la emoción solo si no es la neutra. Sale en
  src/home/kata.json     (lo lee home/homeScenes.js: la tarjeta «Tus coreografías»)
Uso:  python tools/home/kata_para_inicio.py        (hay que repetirlo si cambia Escena/escena4_kata.json)
"""
import json, pathlib, sys
RAIZ = pathlib.Path(__file__).resolve().parent.parent.parent
sys.stdout.reconfigure(encoding='utf-8')
esc = json.loads((RAIZ / 'Escena' / 'escena4_kata.json').read_text(encoding='utf8'))
seqs = [a['sequence'] for a in esc['avatars']]
base = seqs[0]
if any(json.dumps([{k: v for k, v in s.items()} for s in q['steps']], sort_keys=True) != json.dumps(base['steps'], sort_keys=True) for q in seqs):
    sys.exit('Los avatares ya no llevan la misma secuencia: hay que guardar una por avatar')
pasos = []
for s in base['steps']:
    s = dict(s)
    if s.get('emotion', {}).get('id') == 'neutral': s.pop('emotion')
    pasos.append(s)
ligera = {k: v for k, v in esc.items() if k != 'avatars'}
ligera['avatars'] = [{k: v for k, v in a.items() if k != 'sequence'} for a in esc['avatars']]
ligera['kata'] = {**{k: v for k, v in base.items() if k != 'steps'}, 'steps': pasos}
out = RAIZ / 'src' / 'home' / 'kata.json'
out.write_text(json.dumps(ligera, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(f'{out.relative_to(RAIZ)}: {out.stat().st_size // 1024} kB, {len(ligera["avatars"])} avatares, {len(pasos)} pasos ({sum(1 for p in pasos if "emotion" in p)} con emoción)')
