from lib import Escena, mirar

def crear():
    e = Escena('salon_casa', 'Interiores', 'Salón de casa')
    D = 22
    e.sala('Sala blanca', distance=D, height=30, colorA='#e8dcc6', colorB='#7a5a3a')
    e.piso('Madera oscura', tam=D, forma='square', borde='cut')
    e.obj('sofa', 0, 17.5, color='#6a7f9a', color2='#4b5a70', seats=3, height=1.3, backH=1.9, arms=True)
    e.obj('table', 0, 12.6, color='#9a7a4a', color2='#3b2f25', length=5, width=2.4, height=1.6, legs='four')
    for x in (-12.5, 12.5):                                                                  # butacas mirando al centro
        e.obj('sofa', x, 12, yaw=mirar(x, 12), color='#a05a3a', color2='#5a3a2a', seats=1, height=1.3, backH=1.9, arms=True)
    e.obj('table', -20, 4, yaw=90, color='#7a5a3a', color2='#2b2b2b', length=6, width=2, height=1.6, legs='four')   # mueble de la tele
    e.obj('tv', -20, 4, lift=1.6, yaw=90, width=5.5, mount='stand')
    for y in (6, -6): e.obj('shelf', 20.8, y, yaw=-90, color='#8a6a3f', height=8, width=5, depth=1.2, boards=5)
    for x in (-8, 8): e.obj('lamp', x, 19.5, color='#f6e7b0', color2='#2a2a2e', height=7.5, shadeW=1.6, shadeH=1.1)
    e.obj('lamp', -16.5, 15, color='#f6e7b0', color2='#2a2a2e', height=6.5, shadeW=1.4, shadeH=1.0)
    for x in (-19.5, 19.5): e.obj('bush', x, 19.5, color='#4f7a3a', width=2.6, height=2.2, masses=5)
    e.camaras_base(general=((0, -34, 12), (0, 6, 5), 56), extra=[('Sofá', (-8, -4, 4), (0, 16, 3), 56)])
    return e
