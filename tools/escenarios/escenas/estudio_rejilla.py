import math
from lib import Escena

def crear():
    e = Escena('estudio_rejilla', 'Estilizados', 'Estudio con rejilla')
    e.piso('Rejilla', tam=34)
    e.degradado('#3a1aff', '#04041a', 0.9)
    cols = ['#00e5ff', '#ff2ad4', '#ffe600', '#7a2aff']
    for i in range(12):                                                                          # pilares de neón en círculo
        a = math.radians(30 * i + 10)
        e.obj('column', math.cos(a) * 19, math.sin(a) * 19, color=cols[i % 4], color2=cols[i % 4], height=9 + 2 * (i % 3), radius=0.45, shaft='square', ends=False)
    for i in range(8):                                                                           # cubos flotantes
        a = math.radians(45 * i + 20); r = 24 + 3 * (i % 2)
        e.obj('block', math.cos(a) * r, math.sin(a) * r, 5 + 3 * (i % 3), i * 25, color=cols[(i + 1) % 4], shape='box', sx=2.6, sy=2.6, sz=2.6)
    e.camaras_base(general=((0, -44, 16), (0, 6, 5), 54), extra=[('El anillo de neón', (0, 5, 4), (0, 22, 7), 60)])
    return e
