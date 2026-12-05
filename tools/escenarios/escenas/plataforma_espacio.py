import math
from lib import Escena

def crear():
    e = Escena('plataforma_espacio', 'Estilizados', 'Plataforma en el espacio')
    e.piso('Liso azulado', tam=14, borde='cut', color='#2a3a6a')
    e.cielo('Noche', ground='#040612', stars=1.0)
    e.luz('Noche', ambient=0.8, keyInt=1.5, fillInt=0.5, skyColor='#6a78c8')
    for i, (x, y, h) in enumerate(((-9, 13, 6), (3, 17, 4), (10, 12, 8), (-14, 6, 5), (14, 3, 3))):   # ruinas en el borde
        e.obj('column', x, y, color='#cfd6f0', color2='#aab4d8', height=h, radius=0.7, shaft='round', ends=(i % 2 == 0))
    for i in range(14):                                                                          # rocas flotando
        a = math.radians(25 * i + 5); r = 20 + 6 * (i % 3)
        e.obj('rock', math.cos(a) * r, math.sin(a) * r, 3 + 2.2 * (i % 5), i * 40, scale=1.0 + 0.4 * (i % 3), color='#8a8f9e', size=2.6, squash=0.65, irreg=0.7, seed=i + 2)
    e.obj('block', 34, 52, 6, color='#d9702f', shape='sphere', sx=20, sy=20, sz=20)               # un planeta y su luna
    e.obj('block', 10, 56, 17, color='#cfd6f0', shape='sphere', sx=6, sy=6, sz=6)
    e.camaras_base(general=((0, -40, 14), (0, 10, 6), 54), extra=[('El planeta', (-6, -12, 6), (30, 50, 12), 56)])
    return e
