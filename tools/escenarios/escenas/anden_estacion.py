from lib import Escena

def crear():
    e = Escena('anden_estacion', 'Ciudades_e_Historia', 'Andén de estación')
    e.piso('Hormigón', tam=36, color='#8c8c8c', color2='#6f6f6f')
    e.cielo('Nublado')
    for x in (-24, -16, -8, 8, 16, 24): e.obj('column', x, 10, color='#6a707a', color2='#555a63', height=12, radius=0.5, shaft='square', ends=False)   # marquesina
    for x in (-20, 0, 20): e.obj('block', x, 14, 12, color='#4a505a', shape='box', sx=20, sy=0.8, sz=14)
    for x in (-10, 10): e.obj('block', x, 14, color='#e8c830', shape='box', sx=20, sy=0.2, sz=0.5)                  # línea amarilla del borde
    for y in (17.5, 20.5):                                                                                          # las vías
        for x in (-10, 10): e.obj('block', x, y, color='#3a3a40', shape='box', sx=20, sy=0.3, sz=0.4)
    for x in (-10, 10): e.obj('block', x, 19, color='#5a4a3a', shape='box', sx=20, sy=0.25, sz=5)
    for x in (-10, 10): e.obj('block', x, 25, color=('#2f6a9a', '#a8352a')[x > 0], shape='box', sx=20, sy=6, sz=4)    # el tren
    for x in (-10, 10):
        for k in range(3): e.obj('block', x - 6 + 6 * k, 22.9, 2.6, color='#1a1f28', shape='box', sx=4, sy=1.8, sz=0.2)
    for x in (-24, -14, 14, 24): e.obj('bench', x, -13, color='#4a4036', color2='#2a2a2e', length=5, back=True)
    for x in (-22, -12, 12, 22): e.obj('lamp', x, 10, color='#e8e0c0', color2='#2a2a2e', height=9, shadeW=1.6, shadeH=1.1)
    e.obj('block', -28, -2, color='#2f6aa8', shape='box', sx=0.4, sy=6, sz=3)                                       # cartel
    e.obj('column', -28, -2, color='#4a4a50', color2='#4a4a50', height=3, radius=0.3, shaft='round', ends=False)
    e.obj('shelf', 27, -2, yaw=-90, color='#4a505a', height=6, width=4, depth=1.2, boards=3)
    e.obj('tv', 0, 9.6, lift=7, mount='wall', width=5)
    e.camaras_base(general=((0, -50, 17), (0, 8, 6), 54), extra=[('El tren', (0, -4, 3.5), (0, 24, 4), 58)])
    return e
