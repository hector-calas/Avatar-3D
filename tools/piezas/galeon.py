"""Galeón español como pieza: un casco paramétrico (tipo `hull`), castillos de popa y proa con ventanas encendidas, tres palos (bloques
cilíndricos con afinado), velas cuadradas con la cruz roja, una latina en el mesana, bauprés curvo (tipo `tube`), cañones y faroles.
Sale en
  Piezas/galeon.json        la pieza (Objetos → Piezas → «Cargar pieza…»)
  Registros/galeon.json     su montaje paso a paso (lo reproduce la página de inicio: «Tus objetos»)
Uso:  python tools/piezas/galeon.py
Spec: docs/derecha/mundo/formas_curvas_y_montaje.md §3. El casco no se inclina: el bauprés sube porque el tubo se curva; las velas son planas.
Ejes del barco: `s` crece hacia la proa, que mira hacia el espectador (y = −s en la escena); x es el través.
"""
import json, math, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios')); sys.path.insert(0, str(AQUI))
sys.stdout.reconfigure(encoding='utf-8')
from lib import Escena, escribir_registro
from iglesia import a_pieza

MADERA, CUBIERTA, PALO, VERGA = '#5a3a22', '#b88b5a', '#3b2a1c', '#4a3220'
VELA, CRUZ, ORO, HIERRO, BANDERA = '#efe6d0', '#b3262a', '#d9a826', '#26262a', '#c43b2f'

# casco (los mismos números que el tipo `hull`: hullGeometry.js)
LARGO, MANGA, PUNTAL = 30, 9, 5
PROA, POPA, QUILLA, ARRUFO, ABERTURA = 0.8, 0.3, 0.7, 0.6, -0.15
TM = 0.45


def ancho(t):
    f = POPA if t < TM else PROA
    e = 4 - 3 * f
    u = (TM - t) / TM if t < TM else (t - TM) / (1 - TM)
    fin = 0.5 * (1 - f) ** 1.5
    return fin + (1 - fin) * max(0, 1 - u ** e) ** (1 / e)


def cubierta(s):
    """Altura de la borda en la posición s (−15 popa, +15 proa)."""
    t = (s + LARGO / 2) / LARGO
    return PUNTAL * (1 - ARRUFO * 0.3 * math.sin(math.pi * t))


def semimanga(s, alto):
    """Distancia del costado al eje en la posición s y a la altura `alto` sobre la base del objeto."""
    t = (s + LARGO / 2) / LARGO
    yb = PUNTAL * 0.22 * (1 - math.sin(math.pi * t) ** 0.7)
    yt = cubierta(s)
    v = max(0, min(1, (alto - yb) / (yt - yb)))
    b = 0.85 * (1 - QUILLA)
    forma = lambda q: (b + (1 - b) * math.sin(q * math.pi / 2)) * (1 + ABERTURA * q)
    norm = max(forma(k / 20) for k in range(21))
    return 0.5 * ancho(t) * MANGA * forma(v) / norm


def construir():
    e = Escena('galeon', 'Piezas', 'Galeón español')
    o = lambda tipo, x, s, lift=0, yaw=0, **kw: e.obj(tipo, x, -s, lift, yaw, centro_ok=True, **kw)
    blk = lambda x, s, lift, sx, sy, sz, color, shape='box', yaw=0, **kw: o('block', x, s, lift, yaw, color=color, shape=shape, sx=sx, sy=sy, sz=sz, **kw)

    # ── casco ──
    e.etapa('casco')
    o('hull', 0, 0, 0, 0, color=MADERA, color2=CUBIERTA, largo=LARGO, manga=MANGA, puntal=PUNTAL, proa=PROA, popa=POPA, quilla=QUILLA, arrufo=ARRUFO, abertura=ABERTURA, cubierta=True, simetrico=False, eje='adelante')
    # timón y faroles de popa
    blk(0, -15.4, 0.4, 0.5, 3.6, 1.2, HIERRO)

    # ── castillo de popa: dos cubiertas, ventanas encendidas y una moldura dorada ──
    e.etapa('castillo de popa')
    blk(0, -10.6, 4.4, 6.6, 2.3, 7.0, '#6b4426')
    blk(0, -12.3, 6.7, 6.0, 2.1, 3.6, '#7a5030')
    blk(0, -10.6, 6.65, 6.8, 0.22, 7.2, ORO)
    blk(0, -12.3, 8.75, 6.2, 0.22, 3.8, ORO)
    for xv in (-2.0, 0, 2.0):
        blk(xv, -14.15, 5.2, 0.9, 1.0, 0.2, '#ffd070', glow=0.9)
    for xv in (-1.5, 1.5):
        blk(xv, -14.15, 7.3, 0.8, 0.9, 0.2, '#ffd070', glow=0.9)
    for xv in (-2.7, 2.7):
        o('pill', xv, -13.0, 8.9, 0, color='#ffd070', sx=0.8, sy=1.1, sz=0.8, redondez=1, brillo=1.1)

    # ── castillo de proa ──
    e.etapa('castillo de proa')
    blk(0, 9.8, 4.3, 4.2, 1.9, 4.2, '#6b4426')
    blk(0, 9.8, 6.15, 4.4, 0.22, 4.4, ORO)

    # ── los tres palos (cilindros que se afinan hacia arriba) y las cofas ──
    e.etapa('palos')
    def palo(s, base, alto, d):
        blk(0, s, base, d, alto, d, PALO, shape='cylinder', afinado=0.55)
    palo(0.5, cubierta(0.5) - 0.3, 17.5, 0.62)     # mayor
    palo(7.5, cubierta(7.5) - 0.3, 14.5, 0.55)     # trinquete
    palo(-8.5, 6.5, 11.0, 0.45)                    # mesana, sobre el castillo de popa
    blk(0, 0.5, 11.45, 1.9, 0.25, 1.9, VERGA)      # cofa del palo mayor
    blk(0, 7.5, 9.3, 1.6, 0.25, 1.6, VERGA)        # cofa del trinquete

    # ── velas cuadradas: una verga arriba y la vela colgando (planas, perpendiculares al eje del barco) ──
    e.etapa('velas')
    def vela(s, base, ancho_v, alto_v, cruz=False):
        top = base + alto_v
        blk(0, s, top - 0.05, ancho_v + 0.8, 0.2, 0.2, VERGA)
        blk(0, s, base, ancho_v, alto_v, 0.2, VELA)
        if cruz:
            blk(0, s, base + alto_v * 0.12, 0.55, alto_v * 0.76, 0.32, CRUZ)
            blk(0, s, base + alto_v * 0.36, ancho_v * 0.46, 0.55, 0.32, CRUZ)
    vela(0.5, 6.4, 8.4, 5.4, cruz=True)     # mayor, con la cruz
    vela(0.5, 12.2, 6.2, 4.2)               # gavia
    vela(0.5, 16.9, 4.2, 2.7)               # juanete
    vela(7.5, 6.6, 6.6, 4.4, cruz=True)     # trinquete
    vela(7.5, 11.1, 4.8, 3.3)
    vela(7.5, 14.8, 3.2, 2.1)
    # vela latina del mesana: un triángulo (cuña) con la punta hacia proa
    blk(0, -8.0, 7.0, 0.2, 6.4, 5.4, VELA, shape='wedge', yaw=180)
    blk(0, -8.0, 6.95, 0.2, 0.2, 5.8, VERGA)

    # ── bauprés: un tubo que sube suavemente hacia proa ──
    e.etapa('aparejo y cañones')
    o('tube', 0, 17.8, 4.4, 0, color=PALO, radio=0.3, largo=8.5, arco=24, plano=270, afinado=0.7, eje='adelante')

    # ── cañones: una placa oscura en el costado y el tubo del cañón saliendo ──
    for sg in (-1, 1):
        for s in (-5.5, -2.0, 1.5, 5.0):
            w = semimanga(s, 2.6)
            blk(sg * (w + 0.02), s, 2.1, 0.2, 0.9, 1.0, '#1c1c1f')
            blk(sg * (w + 0.4), s, 2.45, 0.9, 0.34, 0.34, HIERRO)

    # ── banderas ──
    for s, top in ((0.5, 4.7 + 17.2), (7.5, 4.7 + 14.2), (-8.5, 6.5 + 10.8)):
        blk(0, s - 0.7, top, 0.2, 0.7, 1.4, BANDERA)
    return e


if __name__ == '__main__':
    e = construir()
    if e.errores: sys.exit('Errores: ' + '; '.join(e.errores))
    for a in e.avisos: print('aviso:', a)
    ox, oy, base, items = a_pieza(e.objetos, 'Galeón español')
    print(f'{len(items)} objetos en la pieza')
    (RAIZ / 'Piezas' / 'galeon.json').write_text(json.dumps({'v': 2, 'type': 'piece', 'name': 'Galeón español', 'items': items}, indent=1, ensure_ascii=False), encoding='utf8')
    escribir_registro('galeon', items, dict(e._etapas))
    print('escritos Piezas/galeon.json y Registros/galeon.json')
