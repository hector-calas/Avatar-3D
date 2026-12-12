"""Comprueba (y opcionalmente arregla) el espacio central libre y los rangos de una escena ya escrita.

Uso:  python tools/escenarios/comprobar.py Escena/Ciudades_e_Historia/grecia.json [--arreglar]
Mide, para cada objeto que llega al suelo, su distancia al origen (con su huella real) y avisa de los que
están a menos de LIBRE. Con --arreglar aleja radialmente a los infractores hasta dejar el centro libre y
reescribe el archivo. Las bases llanas que cubren el centro (tarimas, rings: de hasta 4 de alto) se aceptan.
"""
import json, math, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import lib
from lib import CAT, LIBRE, _rect, _radio, _dist_rect

def distancia(o):
    sch = CAT['objetos'][o['type']]['params']
    full = {**{k: d['def'] for k, d in sch.items()}, **o.get('params', {})}
    r = _rect(o['type'], full, o.get('scale', 1))
    return _dist_rect(o['x'], o['y'], o.get('yaw', 0), *r) if r else max(0.0, math.hypot(o['x'], o['y']) - _radio(o['type'], full, o.get('scale', 1))), full

args = [a for a in sys.argv[1:] if not a.startswith('--')]
arreglar = '--arreglar' in sys.argv
for f in args:
    p = pathlib.Path(f); d = json.loads(p.read_text(encoding='utf8')); malos = []
    for o in d.get('objects', []):
        if o['type'] not in CAT['objetos'] or o.get('lift', 0) >= 8: continue
        dist, full = distancia(o)
        if dist >= LIBRE: continue
        if dist == 0 and o['type'] in ('platform', 'block') and full.get('height', full.get('sy', 9)) <= 4: continue     # base llana bajo los avatares
        malos.append((o, dist))
    fl = (d.get('floor') or {}).get('params', {}); tam = min(40, max(8, fl.get('size', 25))); cuad = fl.get('shape', 'disc') == 'square'
    fuera = [o for o in d.get('objects', []) if not o.get('fixed') and (max(abs(o['x']), abs(o['y'])) if cuad else math.hypot(o['x'], o['y'])) > tam]
    if fuera: print(f'{p.name}: ¡{len(fuera)} objeto(s) con el centro FUERA del piso (radio {tam}) y caerán! Usa lib.ajustar_al_piso o regenera la escena')
    print(f'{p.name}: {len(d.get("objects", []))} objetos, {len(malos)} invaden el centro libre')
    for o, dist in malos:
        print(f'   {o["type"]} en ({o["x"]}, {o["y"]}) a {dist:.1f}')
        if arreglar:
            r0 = math.hypot(o['x'], o['y']) or 1.0; ux, uy = o['x'] / r0, o['y'] / r0
            for _ in range(60):
                nd, _f = distancia(o)
                if nd >= LIBRE: break
                o['x'], o['y'] = round(o['x'] + ux * 0.5, 2), round(o['y'] + uy * 0.5, 2)
            print(f'      → ({o["x"]}, {o["y"]})')
    if arreglar and malos: p.write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding='utf8')
