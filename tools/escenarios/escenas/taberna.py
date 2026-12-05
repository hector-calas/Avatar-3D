from lib import Escena, mirar

def crear():
    e = Escena('taberna', 'Interiores', 'Taberna')
    D = 24
    e.sala('Cabaña de madera', distance=D, height=30, sides='three')
    e.piso('Madera oscura', tam=D, forma='square', borde='cut')
    for x in (-14, 14):                                                                      # mesas largas con bancos a los dos lados
        e.obj('table', x, 11, color='#7a5232', color2='#2a1c12', length=10, width=3, height=1.8, legs='block')
        for dy in (-2.6, 2.6): e.obj('bench', x, 11 + dy, color='#5a3a22', color2='#2a1c12', length=9, back=False)
        e.obj('lamp', x, 11, lift=1.8, color='#f2c070', color2='#2a1c12', height=2.2, shadeW=1.1, shadeH=0.8)
    e.obj('table', 0, 19, color='#6a4a2a', color2='#2a1c12', length=12, width=2.4, height=2.6, legs='block')   # la barra
    for x in (-4, 0, 4): e.obj('chair', x, 15.4, yaw=180, color='#5a3a22', color2='#2a1c12', height=1.8, width=1.4, backH=0.8, legs='pedestal')
    e.obj('shelf', 0, 23.2, color='#5a3a22', height=9, width=8, depth=1.3, boards=6)
    for x, y in ((-19, 21), (-16.5, 21.5), (-14, 21), (15, 21.5), (17.5, 21), (20, 21.5)):      # barriles
        e.obj('block', x, y, color='#6e4a2a', shape='cylinder', sx=2.4, sy=3.0, sz=2.4)
    e.obj('block', -22.4, 0, color='#6d5a50', shape='box', sx=2.2, sy=7, sz=6)                    # chimenea
    e.obj('block', -22.1, 0, color='#1a1410', shape='box', sx=2.3, sy=3, sz=3.4)
    e.obj('brazier', -19.6, -3.5, color='#2e2c2a', height=2.2, width=1.8)                       # fuego junto a la chimenea
    e.obj('lamp', -19, 2.5, color='#f2c070', color2='#2a1c12', height=6, shadeW=1.3, shadeH=1.0)
    e.camaras_base(general=((0, -34, 12), (0, 8, 5), 58), extra=[('La barra', (-6, 2, 4), (0, 19, 3.2), 58)])
    return e
