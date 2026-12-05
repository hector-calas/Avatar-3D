"""Iglesia como pieza: se construye con objetos sueltos (lib.py), se agrupa en una pieza (como hace
«Agrupar» de la aplicación: centrada en el conjunto y apoyada en su base) y se escribe en
  Piezas/iglesia.json            la pieza sola (Escena → pestaña Objetos → Piezas → «Cargar pieza…»)
  Escena/construccion.json       la escena de pruebas, con la pieza colocada (se conservan piso, luz y fondo)
Uso:  python tools/piezas/iglesia.py
"""
import json, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios'))
sys.stdout.reconfigure(encoding='utf-8')
from lib import Escena

PIEDRA, BASE, TEJA, PIZARRA, ORO, MADERA = '#ece4d2', '#9a958a', '#8a3b2c', '#4c4a55', '#d9a826', '#5a3f2a'
VIDRIOS = ('#3a6fd0', '#c8402f', '#d9a826')


def construir():
    e = Escena('iglesia', 'Piezas', 'Iglesia')
    o = lambda tipo, x, y, lift=0, yaw=0, **kw: e.obj(tipo, x, y, lift, yaw, centro_ok=True, **kw)
    B = 0.6                                   # alto de la plataforma: todo lo demás se apoya encima
    TW, NW, NL = 4.4, 9.0, 14.4               # ancho de la torre, ancho y largo de la nave
    NY0 = TW                                  # la nave empieza donde acaba la torre
    NH, TH = 6.5, 11.0                        # alto de los muros de la nave y de la torre
    seg = NL / 3                              # largo de cada tramo de muro con ventana
    cy = NY0 + NL / 2                         # centro de la nave en Y

    o('platform', 0, (NY0 + NL - 0.6) / 2 - 0.3, color=BASE, length=NW + 1.4, width=min(20, NY0 + NL + 1.2), height=B)
    o('stairs', 0, -1.45, B - 0.5, color=BASE, steps=2, rise=0.3, run=0.9, width=3.2)

    # la torre: puerta en la fachada y una ventana en cada lado
    o('wall', 0, 0, B, 0, color=PIEDRA, length=TW, height=TH, thick=0.6, hole='door', holeW=2.4, holeX=0, doorH=4.2)
    o('block', 0, 0, B, 0, color=MADERA, shape='box', sx=2.4, sy=4.2, sz=0.25)
    for sg, v in zip((-1, 1), VIDRIOS):
        o('wall', sg * TW / 2, TW / 2, B, 90, color=PIEDRA, length=TW, height=TH, thick=0.6, hole='window', holeW=1.2, holeX=0, sill=6.2, winH=2.6)
        o('block', sg * TW / 2, TW / 2, B + 6.2, 90, color=v, shape='box', sx=1.2, sy=2.6, sz=0.2, glow=0.5)

    # la nave: muro de entrada, seis ventanas laterales (tres por lado) y el muro del fondo con el rosetón
    o('wall', 0, NY0, B, 0, color=PIEDRA, length=NW, height=NH, thick=0.6)
    for sg in (-1, 1):
        for k in range(3):
            y = NY0 + seg / 2 + seg * k
            o('wall', sg * NW / 2, y, B, 90, color=PIEDRA, length=seg, height=NH, thick=0.6, hole='window', holeW=1.6, holeX=0, sill=2.0, winH=3.4)
            o('block', sg * NW / 2, y, B + 2.0, 90, color=VIDRIOS[(k + (sg > 0)) % 3], shape='box', sx=1.6, sy=3.4, sz=0.2, glow=0.5)
    o('wall', 0, NY0 + NL, B, 0, color=PIEDRA, length=NW, height=NH, thick=0.6, hole='window', holeW=2.6, holeX=0, sill=2.2, winH=3.2)
    o('block', 0, NY0 + NL, B + 2.2, 0, color=VIDRIOS[2], shape='box', sx=2.6, sy=3.2, sz=0.2, glow=0.6)

    # el tejado a dos aguas de la nave (la cumbrera va a lo largo)
    for sg in (-1, 1):
        o('block', sg * NW / 4, cy, B + NH, sg * 90, color=TEJA, shape='wedge', sx=NL + 1.4, sy=3.6, sz=NW / 2 + 0.7)

    # remate de la torre: losa, campanario abierto con campana, cornisa, aguja y cruz
    tx, ty, top = 0, TW / 2, B + TH
    o('block', tx, ty, top, 0, color=PIEDRA, shape='box', sx=TW + 0.6, sy=0.4, sz=TW + 0.6)
    for sx in (-1, 1):
        for sy in (-1, 1):
            o('column', tx + sx * (TW / 2 - 0.2), ty + sy * (TW / 2 - 0.2), top + 0.4, 0, color=PIEDRA, color2=PIEDRA, height=3.0, radius=0.3, shaft='square', ends=False)
    o('block', tx, ty, top + 0.5, 0, color=ORO, shape='sphere', sx=0.9, sy=1.0, sz=0.9)
    o('block', tx, ty, top + 3.4, 0, color=PIZARRA, shape='box', sx=TW + 0.8, sy=0.4, sz=TW + 0.8)
    o('block', tx, ty, top + 3.8, 0, color=PIZARRA, shape='cone', sx=TW + 0.4, sy=7.0, sz=TW + 0.4)
    o('block', tx, ty, top + 10.8, 0, color=ORO, shape='box', sx=0.22, sy=1.6, sz=0.22)
    o('block', tx, ty, top + 11.6, 0, color=ORO, shape='box', sx=1.0, sy=0.22, sz=0.22)

    for sg in (-1, 1): o('lamp', sg * 3.4, -2.2, 0, 0, color='#f3e3b5', color2='#2a2a2d', height=3.2, shadeW=1.1, shadeH=0.9, power=0.8)
    return e


def a_pieza(objetos, nombre):
    """Lo mismo que makePiece (src/objects.js): centro del conjunto en X/Y y base en el objeto más bajo."""
    xs, ys = [o['x'] for o in objetos], [o['y'] for o in objetos]
    ox, oy = round((min(xs) + max(xs)) / 2, 1), round((min(ys) + max(ys)) / 2, 1)
    base = min(o['lift'] for o in objetos)
    items = []
    for k, o in enumerate(objetos):
        it = {k2: v for k2, v in o.items() if k2 != 'id'}
        it.update(id=f'o{k + 1}', x=round(o['x'] - ox, 2), y=round(o['y'] - oy, 2), lift=round(o['lift'] - base, 2))
        items.append(it)
    return ox, oy, base, items


if __name__ == '__main__':
    e = construir()
    if e.errores: sys.exit('Errores: ' + '; '.join(e.errores))
    for a in e.avisos: print('aviso:', a)
    ox, oy, base, items = a_pieza(e.objetos, 'Iglesia')
    print(f'{len(items)} objetos en la pieza')
    (RAIZ / 'Piezas' / 'iglesia.json').write_text(json.dumps({'v': 2, 'type': 'piece', 'name': 'Iglesia', 'items': items}, indent=1, ensure_ascii=False), encoding='utf8')

    ruta = RAIZ / 'Escena' / 'construccion.json'
    esc = json.loads(ruta.read_text(encoding='utf8'))
    esc['objects'] = [{'id': 'o1', 'type': 'piece', 'visible': True, 'x': 0, 'y': 16, 'lift': 0, 'yaw': 0, 'scale': 1,
                       'color': '#ffffff', 'color2': '#ffffff', 'color3': '#ffffff', 'params': {}, 'piece': {'name': 'Iglesia', 'items': items}}]
    cam = Escena('c', 'x', 'c')
    cam.camaras_base(general=((0, -34, 12), (0, 16, 6), 50), esquina=((22, -26, 14), (0, 15, 7), 50),
                     extra=[('Fachada', (0, -12, 4), (0, 16, 7), 50), ('Tres cuartos', (14, -8, 6), (0, 15, 7), 50), ('Por detrás', (-18, 38, 10), (0, 16, 7), 50)])
    esc['camera'] = cam.a_dict()['camera']
    ruta.write_text(json.dumps(esc, indent=1, ensure_ascii=False), encoding='utf8')
    print('escritos Piezas/iglesia.json y Escena/construccion.json')
