"""Cohete de dos etapas al estilo Falcon 9, en su plataforma con torre de servicio. Sale en
  Piezas/cohete.json     la pieza
  Registros/cohete.json  su montaje paso a paso (lo reproduce la página de inicio: «Tus objetos»)
Uso:  python tools/piezas/cohete.py
Cuerpos de revolución con bloques cilíndricos y un torno para la cofia; las patas son cuñas (el objeto no se inclina). Spec: docs/derecha/mundo/formas_curvas_y_montaje.md §3.
"""
import json, math, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios')); sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
from lib import Escena, escribir_registro
from iglesia import a_pieza

BLANCO, NEGRO, METAL, HORMIGON, TORRE = '#f2f2f4', '#1c1c20', '#3a3a40', '#8a8a8e', '#9aa0a8'


def construir():
    e = Escena('cohete', 'Piezas', 'Cohete')
    o = lambda tipo, x, y, lift=0, yaw=0, **kw: e.obj(tipo, x, y, lift, yaw, centro_ok=True, **kw)
    blk = lambda x, y, lift, sx, sy, sz, color, shape='box', yaw=0, **kw: o('block', x, y, lift, yaw, color=color, shape=shape, sx=sx, sy=sy, sz=sz, **kw)
    D = 3.0   # diámetro del cuerpo

    e.etapa('plataforma')
    o('platform', 3.5, 0, 0, 0, color=HORMIGON, length=16, width=13, height=0.6)

    e.etapa('motores')
    blk(0, 0, 1.2, D, 0.5, D, METAL, shape='cylinder')
    blk(0, 0, 0.6, 0.8, 0.7, 0.8, METAL, shape='cone')
    for k in range(8):
        a = math.radians(45 * k)
        blk(math.cos(a) * 1.05, math.sin(a) * 1.05, 0.6, 0.7, 0.7, 0.7, METAL, shape='cone')

    e.etapa('primera etapa')
    blk(0, 0, 1.7, D, 15.0, D, BLANCO, shape='cylinder')
    blk(0, 0, 12.2, D + 0.08, 0.9, D + 0.08, NEGRO, shape='cylinder')       # franja
    for sx, sy, yaw in ((1, 0, 0), (-1, 0, 0), (0, 1, 90), (0, -1, 90)):     # aletas reticuladas, junto a la parte alta de la etapa
        blk(sx * (D / 2 + 0.75), sy * (D / 2 + 0.75), 15.2, 1.5, 1.3, 0.2, '#2a2a2e', yaw=yaw)
    for (sx, sy, yaw) in ((1, 0, 90), (-1, 0, -90), (0, 1, 180), (0, -1, 0)):   # patas: cuñas con el lado alto contra el cuerpo
        blk(sx * (D / 2 + 1.1), sy * (D / 2 + 1.1), 0.6, 0.35, 6.2, 2.2, '#cfd2d8', shape='wedge', yaw=yaw)

    e.etapa('segunda etapa')
    blk(0, 0, 16.7, D, 2.0, D, NEGRO, shape='cylinder')                      # tramo entre etapas
    blk(0, 0, 18.7, D, 8.0, D, BLANCO, shape='cylinder')
    o('lathe', 0, 0, 26.7, 0, color=BLANCO, perfil='personalizado', diam=D + 0.2, alto=8, r0=1, r1=1, r2=0.97, r3=0.85, r4=0.55, r5=0.15, facetas=32)

    e.etapa('torre de servicio')
    for sx in (-1, 1):
        for sy in (-1, 1):
            blk(7.0 + sx * 1.4, sy * 1.4, 0.6, 0.5, 20, 0.5, TORRE)
    for lift in (5.5, 11, 16.5):
        for sy in (-1, 1):
            blk(7.0, sy * 1.4, lift, 3.3, 0.25, 0.25, TORRE)
    blk(3.9, 0, 16.4, 5.0, 0.6, 0.7, '#c9a227')                              # brazo de servicio hasta el cohete
    return e


if __name__ == '__main__':
    e = construir()
    if e.errores: sys.exit('Errores: ' + '; '.join(e.errores))
    for a in e.avisos: print('aviso:', a)
    ox, oy, base, items = a_pieza(e.objetos, 'Cohete')
    print(f'{len(items)} objetos en la pieza')
    (RAIZ / 'Piezas' / 'cohete.json').write_text(json.dumps({'v': 2, 'type': 'piece', 'name': 'Cohete', 'items': items}, indent=1, ensure_ascii=False), encoding='utf8')
    escribir_registro('cohete', items, dict(e._etapas))
    print('escritos Piezas/cohete.json y Registros/cohete.json')
