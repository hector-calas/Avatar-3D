from lib import Escena, mirar

def crear():
    e = Escena('plato_tv', 'Interiores', 'Plató de televisión')
    D = 28
    e.sala('Estudio oscuro', distance=D, height=30, sides='back')
    e.piso('Liso azulado', tam=D, forma='square', borde='cut')
    e.obj('platform', 0, 19, color='#2a2e3a', length=20, width=7, height=0.5)                     # estrado del presentador
    e.obj('table', 0, 18, lift=0.5, color='#d8d8de', color2='#2a2e3a', length=9, width=2.6, height=2.4, legs='block')
    for x in (-3, 0, 3): e.obj('chair', x, 20.5, lift=0.5, color='#2a2e3a', color2='#1e1e22', height=1.6, width=1.6, backH=2.2, legs='pedestal')
    for x, lf, w in ((-11, 5, 7), (0, 6, 8), (11, 5, 7)): e.obj('tv', x, 27.4, lift=lf, mount='wall', width=w)
    for x in (-17, 17): e.obj('column', x, 23, color='#1e1e22', color2='#2a2a2e', height=15, radius=0.5, shaft='square', ends=False)
    e.obj('sofa', 15, 7, yaw=-90, color='#8a3a4a', color2='#4a2a2a', seats=2, height=1.3, backH=1.8, arms=True)    # zona de entrevistas
    e.obj('sofa', 15, -2, yaw=-90, color='#3a4a8a', color2='#2a2a4a', seats=1, height=1.3, backH=1.8, arms=True)
    e.obj('table', 11, 3, yaw=90, color='#d8d8de', color2='#2a2e3a', length=3, width=2, height=1.5, legs='pedestal')
    for x, y in ((-20, 6), (-20, -8), (20, -12)): e.obj('lamp', x, y, color='#ffffff', color2='#1e1e22', height=9, shadeW=2.4, shadeH=1.6)
    e.camaras_base(general=((0, -40, 13), (0, 8, 5), 56), extra=[('La mesa', (0, 2, 5), (0, 19, 4), 58)])
    return e
