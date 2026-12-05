from lib import Escena, mirar

def crear():
    e = Escena('gimnasio_boxeo', 'Interiores', 'Gimnasio de boxeo')
    D = 24
    e.sala('Sala blanca', distance=D, height=30)
    e.piso('Madera clara', tam=D, forma='square', borde='cut')
    for x, c in zip((-16, -8, 8, 16), ('#a02f2f', '#2f4fa0', '#a02f2f', '#2f4fa0')):     # sacos colgados en el fondo
        e.obj('bag', x, 19.5, color=c, color2='#2b2b30', mount='hung', height=8, bagH=3.4, radius=0.65)
    for y in (-6, 8):                                                                       # bancos en la pared izquierda
        e.obj('bench', -21.5, y, yaw=90, color='#8a5a35', color2='#2b2b30', length=6, back=False)
    for y in (-8, 6):                                                                       # estanterías de material en la derecha
        e.obj('shelf', 22.7, y, yaw=-90, color='#d8d8dc', height=7, width=5, depth=1.2, boards=4)
    for x, y, c in ((-19, -14, '#c9302c'), (-15.5, -15, '#2c7be5'), (-18, -17.5, '#e5a82c')):   # cajones de salto
        e.obj('block', x, y, color=c, shape='box', sx=3, sy=2.4, sz=3)
    e.obj('platform', 14, -17, color='#3a3f4a', length=10, width=5, height=0.4)
    e.obj('tv', 0, 23.5, lift=7, mount='wall', width=6)
    for x in (-21, 21): e.obj('lamp', x, 21, color='#f6e7b0', color2='#2a2a2e', height=9, shadeW=1.6, shadeH=1.2)
    e.obj('makiwara', -10, 21, color='#8a6a3f')
    e.camaras_base(general=((0, -36, 13), (0, 6, 5), 56), extra=[('Sacos', (0, 4, 4), (0, 20, 4.5), 58)])
    return e
