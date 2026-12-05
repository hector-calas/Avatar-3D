import math
from lib import Escena, mirar

def crear():
    e = Escena('galeria_arte', 'Interiores', 'Galería de arte')
    D = 24
    e.sala('Sala blanca', distance=D, height=30, colorA='#f2f0ec', colorB='#bdb8ae', dado=0)
    e.piso('Madera clara', tam=D, forma='square', borde='cut')
    formas = [('sphere', '#d9402f'), ('cone', '#2c7be5'), ('cylinder', '#e5b02c'), ('box', '#2ca56a'), ('sphere', '#8a3df0'), ('cone', '#e5502c'), ('cylinder', '#2cb8c9'), ('box', '#e0306a')]
    for i, (sh, c) in enumerate(formas):                                                      # esculturas sobre pedestales en círculo
        a = math.radians(22 + 45 * i); x, y = math.cos(a) * 15, math.sin(a) * 15
        e.obj('platform', x, y, color='#ffffff', length=3, width=3, height=2.2)
        e.obj('block', x, y, lift=2.2, yaw=i * 30, color=c, shape=sh, sx=2.2, sy=3.2, sz=2.2)
    cuadros = ['#d9402f', '#2c7be5', '#e5b02c', '#2ca56a', '#8a3df0']
    for x, c in zip((-16, -8, 0, 8, 16), cuadros): e.obj('block', x, 23.7, lift=5, color=c, shape='box', sx=5, sy=4, sz=0.3)
    for y, c in zip((-12, 0, 12), cuadros[1:4]):
        e.obj('block', -23.7, y, lift=5, color=c, shape='box', sx=0.3, sy=4, sz=5)
        e.obj('block', 23.7, y, lift=5, color=cuadros[(cuadros.index(c) + 2) % 5], shape='box', sx=0.3, sy=4, sz=5)
    e.obj('bench', -12, -17, color='#2a2a2e', color2='#2a2a2e', length=6, back=False)
    e.obj('bench', 12, -17, color='#2a2a2e', color2='#2a2a2e', length=6, back=False)
    e.camaras_base(general=((0, -36, 13), (0, 6, 5), 58), extra=[('Cuadros', (0, 4, 5), (0, 23, 5), 62)])
    return e
