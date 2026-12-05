from lib import Escena

def crear():
    e = Escena('patio_castillo', 'Ciudades_e_Historia', 'Patio de castillo')
    e.piso('Hormigón', tam=30, forma='square', borde='cut')
    e.cielo('Día', clouds=0.5)
    P, P2 = '#9a948a', '#7a756c'
    e.obj('wall', -12.5, 28, color=P, length=21, height=14, thick=1.6)                           # el muro del fondo, con una puerta en el centro
    e.obj('wall', 12.5, 28, color=P, length=21, height=14, thick=1.6)
    e.obj('wall', 0, 28, color=P, length=4, height=14, thick=1.6, hole='door', holeW=3.4, holeX=0, doorH=9)
    for sg in (-1, 1): e.obj('wall', sg * 29, 10, 0, 90, color=P, length=30, height=14, thick=1.6)
    for sg in (-1, 1):
        for x, y in ((sg * 29, 28), (sg * 29, -4)):
            e.obj('block', x, y, color=P2, shape='cylinder', sx=7, sy=20, sz=7)
            e.obj('block', x, y, 20, color='#7a3a30', shape='cone', sx=8.6, sy=6.4, sz=8.6)
    e.obj('stairs', 22, 16, yaw=-90, color=P, steps=10, rise=0.7, run=1.2, width=3)             # escalera al camino de ronda
    e.obj('block', 27, 16, color=P2, shape='box', sx=3, sy=7, sz=20)
    for x, y in ((-6, 25), (6, 25), (-26, 12), (26, -1)): e.obj('lamp', x, y, color='#f2a040', color2='#2a2a2e', height=5.5, shadeW=1.0, shadeH=0.9)
    for x in (-13, 13):                                                                       # estandartes
        e.obj('column', x, 24, color='#4a4a50', color2='#4a4a50', height=11, radius=0.3, shaft='round', ends=False)
        e.obj('block', x, 24.4, 6.5, color='#b8352a' if x < 0 else '#2f4aa8', shape='box', sx=0.2, sy=4.2, sz=2.6)
    WX, WY = -17, 10                                                                          # el pozo
    e.obj('block', WX, WY, color='#8a8478', shape='cylinder', sx=3.6, sy=1.3, sz=3.6)
    for dx in (-1.6, 1.6): e.obj('column', WX + dx, WY, 1.3, color='#6a4a2f', color2='#6a4a2f', height=3.6, radius=0.3, shaft='square', ends=False)
    e.obj('block', WX, WY, 4.9, color='#6a3f30', shape='cone', sx=4.4, sy=1.6, sz=4.4)
    for x, y in ((-24, -10), (-21, -13), (22, 20), (24, 22)): e.obj('block', x, y, color='#7a5232', shape='cylinder', sx=1.8, sy=2.2, sz=1.8)
    for x in (-18, 18): e.obj('makiwara', x, -14, yaw=mirar_(x, -14), color='#8a6a3f')
    e.obj('bench', 16, 6, yaw=-90, color='#7a5232', color2='#2b2b30', length=5, back=False)
    e.obj('block', -15, -20, color='#8a6a3f', shape='box', sx=5, sy=2, sz=3)
    e.camaras_base(general=((0, -46, 15), (0, 10, 6), 56), extra=[('La puerta', (0, -4, 4), (0, 28, 5), 58)])
    return e

def mirar_(x, y):
    from lib import mirar
    return mirar(x, y)
