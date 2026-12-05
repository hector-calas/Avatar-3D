from lib import Escena, mirar

def crear():
    e = Escena('loft_industrial', 'Interiores', 'Loft industrial')
    D = 26
    e.sala('Ladrillo', distance=D, height=30, sides='three')
    e.piso('Hormigón', tam=D, forma='square', borde='cut')
    for x, y in ((-16, 9), (16, 9), (-16, -10), (16, -10)):
        e.obj('column', x, y, color='#8c8c8c', color2='#6f6f6f', height=16, radius=0.9, shaft='square', ends=False)
    for y in (9, -10):
        for x in (-8.5, 8.5): e.obj('block', x, y, lift=16, color='#6f6f6f', shape='box', sx=17, sy=1, sz=1.4)
    e.obj('sofa', -13, 20, color='#3d3d42', color2='#2a2a2e', seats=3, height=1.3, backH=1.9, arms=True)
    e.obj('table', -13, 15.5, color='#7a5a3a', color2='#1e1e22', length=5, width=2.4, height=1.6, legs='pedestal')
    for x in (-6, 0): e.obj('shelf', x, 25, color='#2f3138', height=10, width=6, depth=1.3, boards=6)
    e.obj('platform', 16, 20, color='#5a4a3a', length=12, width=9, height=4)                      # altillo
    e.obj('fence', 16, 15.7, lift=4, color='#1e1e22', length=12, height=2, spacing=1.8, rails=2, postT=0.2)
    e.obj('stairs', 5.1, 20, yaw=-90, color='#7a6a58', steps=8, rise=0.5, run=1.2, width=3)
    e.obj('shelf', 16, 24.5, lift=4, color='#2f3138', height=6, width=7, depth=1.2, boards=4)
    for x, y in ((-22, 19), (23, -17)): e.obj('lamp', x, y, color='#e8d9a0', color2='#1e1e22', height=9, shadeW=2.2, shadeH=1.4)
    e.obj('table', -19, -13, color='#7a5a3a', color2='#1e1e22', length=5, width=2.6, height=1.7, legs='four')
    for dx in (-1.6, 1.6): e.obj('chair', -19 + dx, -10.6, yaw=180, color='#c9a84a', color2='#1e1e22', height=1.4, width=1.5, backH=2.0, legs='four')
    e.camaras_base(general=((0, -38, 14), (0, 8, 6), 56), extra=[('El altillo', (2, -6, 5), (16, 19, 5), 58)])
    return e
