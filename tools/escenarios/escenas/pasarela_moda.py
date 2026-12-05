from lib import Escena

def crear():
    e = Escena('pasarela_moda', 'Deporte_y_Espectaculo', 'Pasarela de moda')
    e.piso('Losas oscuras', tam=36, color='#16171d', grout='#0b0b0f')
    e.degradado('#7a1a5a', '#07040f', 0.95)
    e.obj('platform', 0, 0, color='#f2f0ee', length=18, width=18, height=0.8, centro_ok=True)         # el escenario de los modelos
    e.obj('platform', 0, 19, color='#f2f0ee', length=20, width=5, height=0.8, yaw=90)               # la pasarela hacia el fondo
    e.obj('platform', 0, 30, color='#f2f0ee', length=12, width=4, height=0.8)                       # y su remate en T
    for y in (13, 17, 21, 25, 29):
        for x in (-5.4, -8.4, 5.4, 8.4): e.obj('chair', x, y, yaw=90 if x < 0 else -90, color='#d8d0c8', color2='#8a8a90', height=1.4, width=1.6, backH=2.2, legs='four')
    for x, y in ((-14, 8), (14, 8), (-14, -8), (14, -8), (-14, 24), (14, 24)): e.obj('lamp', x, y, color='#ffffff', color2='#2a2a2e', height=9, shadeW=2.6, shadeH=1.6)
    for sg in (-1, 1): e.obj('column', sg * 7, 34, color='#e8e0e8', color2='#e8e0e8', height=9, radius=0.5, shaft='round', ends=False)
    e.camaras_base(general=((0, -44, 16), (0, 10, 4), 54), extra=[('La pasarela', (0, -9, 4), (0, 28, 2), 52)])
    return e
