from lib import Escena

def crear():
    e = Escena('pista_deportiva', 'Deporte_y_Espectaculo', 'Pista deportiva')
    D = 30
    e.sala('Sala blanca', distance=D, height=30, colorA='#d8dce2', colorB='#6a727c')
    e.piso('Madera clara', tam=D, forma='square', borde='cut')
    for x in (-18, 18):                                                                          # el contorno de la pista
        for y in (-9, 9): e.obj('block', x, y, color='#f2f0ee', shape='box', sx=0.4, sy=0.2, sz=18)
    for y in (-16, 16):
        for x in (-9.5, 9.5): e.obj('block', x, y, color='#f2f0ee', shape='box', sx=19, sy=0.2, sz=0.4)
    e.obj('column', 0, 24, color='#4a4a50', color2='#4a4a50', height=10, radius=0.3, shaft='round', ends=False)   # la canasta
    e.obj('block', 0, 23.4, 8, color='#f2f0ee', shape='box', sx=4.4, sy=3, sz=0.2)
    e.obj('block', 0, 22.6, 8.2, color='#e5602c', shape='cylinder', sx=1.8, sy=0.2, sz=1.8)
    for sg in (-1, 1):                                                                           # gradas escalonadas a los lados
        for k in range(3): e.obj('platform', sg * (22 + k * 3), 2, color='#7a8088', length=20, width=3, height=0.8 * (k + 1), yaw=90)
    e.obj('block', 0, 28, 13, color='#1c1c20', shape='box', sx=8, sy=3, sz=0.6)                   # el marcador
    e.obj('block', 0, 27.6, 13.6, color='#3ae56a', shape='box', sx=6, sy=1.5, sz=0.2)
    for x in (-10, 10): e.obj('bench', x, -20, color='#e5602c', color2='#2a2a2e', length=6, back=False)
    for x in (-26, 26): e.obj('lamp', x, -22, color='#ffffff', color2='#3a3d45', height=9, shadeW=2, shadeH=1.3)
    e.camaras_base(general=((0, -44, 16), (0, 6, 5), 56), extra=[('La canasta', (0, -4, 5), (0, 23, 7), 58)])
    return e
