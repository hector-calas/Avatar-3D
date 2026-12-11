"""«Constelación»: un objeto abstracto sin ningún parecido con nada. Una copa dorada de la que sale un tallo retorcido, dos anillos que se cruzan
como un astrolabio, hélices, esferas encendidas y husos flotando sobre una base oscura. Sale en
  Piezas/constelacion.json     la pieza
  Registros/constelacion.json  su montaje paso a paso (lo reproduce la página de inicio: «Tus objetos»)
Uso:  python tools/piezas/constelacion.py
Enseña que con los mismos tipos se puede hacer arte, no solo cosas reconocibles. Spec: docs/derecha/mundo/formas_curvas_y_montaje.md §3.
"""
import json, math, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios')); sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
from lib import Escena, escribir_registro
from iglesia import a_pieza

ORO, MAGENTA, CIAN, LIMA, VIOLETA, NARANJA, BLANCO, BASE = '#d9a826', '#e0409a', '#30c8e0', '#9ae04a', '#7a4ad8', '#f08a30', '#f4f4ff', '#1c1c28'


def construir():
    e = Escena('constelacion', 'Piezas', 'Constelación')
    o = lambda tipo, x, y, lift=0, yaw=0, **kw: e.obj(tipo, x, y, lift, yaw, centro_ok=True, **kw)

    e.etapa('base')
    o('platform', 0, 0, 0, 0, color=BASE, length=14, width=14, height=0.5)

    e.etapa('el eje')
    o('lathe', 0, 0, 0.5, 0, color=ORO, perfil='copa', diam=3.2, alto=5.5, facetas=24, brillo=0.25)
    o('block', 0, 0, 6.0, 0, color=VIOLETA, shape='box', sx=1.2, sy=9, sz=1.2, afinado=0.25, giro=180)
    o('pill', 0, 0, 14.6, 0, color=CIAN, sx=2.4, sy=2.4, sz=2.4, redondez=1, brillo=0.9)

    e.etapa('los anillos')
    L = 13.0; rho = L / (2 * math.pi)                      # un anillo de longitud L tiene radio L/2π y su centro queda a un lado del origen
    o('tube', -rho, 0, 8.4, 0, color=MAGENTA, radio=0.2, largo=L, arco=360, plano=0)
    o('tube', 0, rho, 8.4, 0, color=ORO, radio=0.2, largo=L, arco=360, plano=90)

    e.etapa('hélices')
    for sg, c in ((-1, LIMA), (1, NARANJA)):
        o('tube', sg * 4.6, -3.0, 0.5, 0, color=c, radio=0.16, largo=9, espiras=3.5)
        o('tube', sg * 3.4, 4.2, 0.5, 0, color=c, radio=0.14, largo=7, espiras=2.5)

    e.etapa('esferas y husos')
    for x, y, lift, d, col in ((-4.8, 3.2, 10.5, 1.5, MAGENTA), (4.4, -2.6, 12.0, 1.1, LIMA), (-3.0, -4.6, 6.5, 0.9, NARANJA), (5.0, 3.8, 5.0, 1.3, CIAN), (0.5, 5.0, 12.5, 0.8, BLANCO)):
        o('pill', x, y, lift, 0, color=col, sx=d, sy=d, sz=d, redondez=1, brillo=1.0)
    for x, y, lift, col in ((-5.6, -1.5, 8.0, VIOLETA), (5.8, 0.6, 9.5, ORO), (0, -5.4, 11.0, MAGENTA)):
        o('lathe', x, y, lift, 0, color=col, perfil='huso', diam=1.3, alto=4.2, facetas=16, brillo=0.5)
    return e


if __name__ == '__main__':
    e = construir()
    if e.errores: sys.exit('Errores: ' + '; '.join(e.errores))
    for a in e.avisos: print('aviso:', a)
    ox, oy, base, items = a_pieza(e.objetos, 'Constelación')
    print(f'{len(items)} objetos en la pieza')
    (RAIZ / 'Piezas' / 'constelacion.json').write_text(json.dumps({'v': 2, 'type': 'piece', 'name': 'Constelación', 'items': items}, indent=1, ensure_ascii=False), encoding='utf8')
    escribir_registro('constelacion', items, dict(e._etapas))
    print('escritos Piezas/constelacion.json y Registros/constelacion.json')
