"""Biplano de dos plazas: fuselaje simétrico (tipo `hull`), dos alas con montantes, capó redondeado, hélice, dos cabinas, cola y tren. Sale en
  Piezas/biplano.json     la pieza
  Registros/biplano.json  su montaje paso a paso (lo reproduce la página de inicio: «Tus objetos»)
Uso:  python tools/piezas/biplano.py
Las alas son planas (el objeto no se inclina). `s` crece hacia el morro, que mira al espectador (y = −s). Spec: docs/derecha/mundo/formas_curvas_y_montaje.md §3.
"""
import json, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios')); sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
from lib import Escena, escribir_registro
from iglesia import a_pieza

ROJO, CREMA, METAL, MADERA, NEGRO, CRISTAL = '#c43b2f', '#efe6d0', '#8a8f98', '#7a5030', '#1c1c20', '#8fb8e8'


def construir():
    e = Escena('biplano', 'Piezas', 'Biplano')
    o = lambda tipo, x, s, lift=0, yaw=0, **kw: e.obj(tipo, x, -s, lift, yaw, centro_ok=True, **kw)
    blk = lambda x, s, lift, sx, sy, sz, color, shape='box', yaw=0, **kw: o('block', x, s, lift, yaw, color=color, shape=shape, sx=sx, sy=sy, sz=sz, **kw)
    AX = 2.2   # altura del eje del fuselaje

    e.etapa('fuselaje')
    o('hull', 0, 0, AX - 0.9, 0, color=ROJO, largo=10.5, manga=1.8, puntal=1.8, proa=0.6, popa=1, quilla=0.5, arrufo=0, abertura=0, cubierta=False, simetrico=True, eje='adelante')
    o('pill', 0, 4.9, AX - 0.85, 0, color=METAL, sx=1.7, sy=1.7, sz=1.5, redondez=0.7)        # capó
    blk(0, 3.4, AX + 0.9, 1.3, 0.3, 1.8, ROJO)                                                    # tapa del motor

    e.etapa('alas')
    blk(0, 0.8, 4.4, 12.0, 0.2, 2.3, CREMA)                                                       # ala superior
    blk(0, 0.5, 1.5, 11.0, 0.2, 2.1, CREMA)                                                       # ala inferior
    for sg in (-1, 1):
        blk(sg * 6.0, 0.8, 4.4, 0.3, 0.2, 2.3, ROJO)                                              # puntas rojas
        blk(sg * 5.5, 0.5, 1.5, 0.3, 0.2, 2.1, ROJO)
        for x in (2.6, 5.0):                                                                      # montantes entre las alas
            blk(sg * x, 1.2, 1.7, 0.2, 2.7, 0.2, MADERA)
            blk(sg * x, 0.2, 1.7, 0.2, 2.7, 0.2, MADERA)
    for sg in (-1, 1):                                                                            # montantes del centro al fuselaje
        blk(sg * 0.7, 1.8, 3.1, 0.2, 1.4, 0.2, MADERA)
        blk(sg * 0.7, -0.2, 3.1, 0.2, 1.4, 0.2, MADERA)

    e.etapa('cabinas y hélice')
    for s in (1.7, -0.7):
        blk(0, s, AX + 0.8, 0.95, 0.25, 1.15, NEGRO)
    blk(0, 2.5, AX + 0.9, 0.95, 0.6, 0.2, CRISTAL, glow=0.2)                                      # parabrisas
    o('pill', 0, 6.0, AX - 0.25, 0, color=NEGRO, sx=0.6, sy=0.6, sz=0.7, redondez=1)              # buje de la hélice
    blk(0, 6.25, AX - 1.55, 0.3, 3.2, 0.2, MADERA)                                                # hélice

    e.etapa('cola')
    blk(0, -4.6, AX, 0.2, 2.3, 2.1, ROJO, shape='wedge')                                          # deriva (alta hacia atrás)
    blk(0, -4.2, AX + 0.2, 4.6, 0.2, 1.5, CREMA)                                                  # estabilizador
    blk(0, -5.0, AX - 0.1, 0.2, 0.2, 0.2, METAL)

    e.etapa('tren de aterrizaje')
    for sg in (-1, 1):
        o('pill', sg * 1.3, 2.4, 0, 0, color=NEGRO, sx=0.35, sy=1.3, sz=1.3, redondez=1)
        blk(sg * 1.3, 2.4, 0.6, 0.2, 1.4, 0.2, METAL)
        blk(sg * 0.8, 2.4, 1.3, 0.2, 0.2, 0.2, METAL)
    o('pill', 0, -4.2, 0, 0, color=NEGRO, sx=0.3, sy=0.6, sz=0.6, redondez=1)
    return e


if __name__ == '__main__':
    e = construir()
    if e.errores: sys.exit('Errores: ' + '; '.join(e.errores))
    for a in e.avisos: print('aviso:', a)
    ox, oy, base, items = a_pieza(e.objetos, 'Biplano')
    print(f'{len(items)} objetos en la pieza')
    (RAIZ / 'Piezas' / 'biplano.json').write_text(json.dumps({'v': 2, 'type': 'piece', 'name': 'Biplano', 'items': items}, indent=1, ensure_ascii=False), encoding='utf8')
    escribir_registro('biplano', items, dict(e._etapas))
    print('escritos Piezas/biplano.json y Registros/biplano.json')
