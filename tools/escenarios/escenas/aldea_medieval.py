import math
from lib import Escena

def crear():
    e = Escena('aldea_medieval', 'Ciudades_e_Historia', 'Aldea medieval')
    e.piso('Tierra', tam=38)
    e.cielo('Día', haze=0.6, clouds=0.6)
    for x, y, w, d, h, yw in ((-19, 8, 10, 8, 6, 90), (-18, 22, 9, 8, 7, 80), (-4, 28, 10, 8, 6.5, 0), (13, 27, 9, 8, 7, -10), (20, 10, 10, 8, 6, -90), (19, -6, 8, 7, 5.5, -95)):
        e.casa(x, y, w, d, h, color=e.rng.choice(['#e0d2b4', '#d6c4a0', '#e8dcc0']), tejado=e.rng.choice(['#8a4a35', '#6a3f30', '#7a5238']), yaw=yw)
    e.obj('block', -25, -2, color='#d6c4a0', shape='box', sx=6, sy=14, sz=6)                    # el campanario
    e.obj('block', -25, -2, 14, color='#6a3f30', shape='cone', sx=7, sy=6, sz=7)
    for i, (x, y) in enumerate(((-17, -12), (17, -12), (-26, -4))):                               # puestos de mercado, a los lados
        e.obj('table', x, y, color='#8a6a3f', color2='#3b2f25', length=5, width=2.4, height=1.8, legs='four')
        for sx in (-2.3, 2.3): e.obj('column', x + sx, y - 1.3, color='#6a4a2f', color2='#6a4a2f', height=5, radius=0.3, shaft='square', ends=False)
        e.obj('block', x, y - 0.5, 5, color=('#b8352a', '#e8e2d2', '#2f6aa8')[i], shape='box', sx=6, sy=0.3, sz=4)
        e.obj('block', x + 1.4, y + 0.3, 1.8, color='#d9b44a', shape='box', sx=0.9, sy=0.7, sz=0.9)
    WX, WY = 12, -3                                                                             # el pozo
    e.obj('block', WX, WY, color='#8a8478', shape='cylinder', sx=3.4, sy=1.3, sz=3.4)
    for dx in (-1.5, 1.5): e.obj('column', WX + dx, WY, 1.3, color='#6a4a2f', color2='#6a4a2f', height=3.4, radius=0.3, shaft='square', ends=False)
    e.obj('block', WX, WY, 4.7, 0, color='#6a3f30', shape='cone', sx=4.2, sy=1.6, sz=4.2)
    for x, y in ((-12, 19), (-14, 4), (16, 16), (24, -2), (-23, 15)): e.obj('block', x, y, color='#7a5232', shape='cylinder', sx=1.8, sy=2.2, sz=1.8)   # barriles
    e.obj('fence', 8, 16, color='#7a5a3a', length=14, height=1.8, spacing=2.2, rails=2, postT=0.25)
    e.obj('horse', 23, 20, yaw=-130, color='#8a5a34', color2='#2a1a10', color3='#161616', size=1.0, mane=True)
    for x, y in ((-6, 17), (-3, 15), (2, 19)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#f2f0e8', color2='#d9402f', color3='#e0a53a', size=1.0, beak=0.7, tail=1)
    e.obj('dog', 14, -12, yaw=20, color='#8a6a4a', color2='#5a4632', color3='#1d1d1f', size=1.3, pose='sit', snout=1, ears='drop', tail=True)
    e.disperso('tree', 8, 20, 36, escala=(0.9, 1.3), colores=['#4f8a3f', '#5c9a48'], color2='#5a4632', height=13, crown=4.8, trunk=0.85, puffs=4)
    e.disperso('bush', 8, 12, 32, color='#5a7a3a', width=2.6, height=1.4, masses=4)
    e.camaras_base(general=((0, -50, 17), (0, 8, 5), 54), extra=[('El mercado', (-4, -2, 4), (-17, -12, 3), 58)])
    return e
