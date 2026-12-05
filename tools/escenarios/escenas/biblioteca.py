from lib import Escena, mirar

def crear():
    e = Escena('biblioteca', 'Interiores', 'Biblioteca')
    D = 24
    e.sala('Cabaña de madera', distance=D, height=30, sides='three')
    e.piso('Madera oscura', tam=D, forma='square', borde='cut')
    for x in (-16, -8, 0, 8, 16): e.obj('shelf', x, 23.1, color='#7a5a3a', height=10, width=6, depth=1.3, boards=7)
    for y in (-12, -4, 4, 12):
        e.obj('shelf', -23.1, y, yaw=90, color='#7a5a3a', height=10, width=6, depth=1.3, boards=7)
        e.obj('shelf', 23.1, y, yaw=-90, color='#7a5a3a', height=10, width=6, depth=1.3, boards=7)
    for x in (-13, 13):                                                                      # mesas de lectura con su lámpara y cuatro sillas
        e.obj('table', x, 10, color='#9a7a4a', color2='#3b2f25', length=7, width=3, height=1.7, legs='four')
        e.obj('lamp', x, 10, lift=1.7, color='#2f6a4a', color2='#c9a84a', height=2.4, shadeW=1.3, shadeH=0.9)
        for dx in (-2, 2):
            e.obj('chair', x + dx, 12.6, color='#6a3a2a', color2='#3a2a22', height=1.4, width=1.6, backH=2.2, legs='four')
            e.obj('chair', x + dx, 7.4, yaw=180, color='#6a3a2a', color2='#3a2a22', height=1.4, width=1.6, backH=2.2, legs='four')
    for x in (-20, 20): e.obj('lamp', x, 20, color='#f6e7b0', color2='#2a2a2e', height=8, shadeW=1.6, shadeH=1.1)
    e.obj('sofa', 0, 19.3, color='#7a3a3a', color2='#4a2a2a', seats=2, height=1.3, backH=1.8, arms=True)
    e.camaras_base(general=((0, -34, 12), (0, 8, 5), 58), extra=[('Estantes', (0, 8, 5), (0, 23, 5), 60)])
    return e
