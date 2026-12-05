import math
from lib import Escena

PIEDRA, PIEDRA2 = '#b9b3a6', '#8f8a7e'
ROJO, MADERA, TEJA, ORO = '#a8372b', '#5a3f2a', '#3b3a40', '#d9a826'

def fuente(e, x, y, lado=7.0):
    """Estanque cuadrado de piedra con una fuente de tres pisos en el centro."""
    e.obj('platform', x, y, color=PIEDRA, length=lado, width=lado, height=0.8)
    e.obj('water', x, y, 0.7, color='#4aa0b8', color2='#f0f6f6', width=lado - 0.8, depth=lado - 0.8, waves=0.05, freq=1.4, speed=1.2, foam=True, opacity=0.8)
    e.obj('block', x, y, 0.8, color=PIEDRA2, shape='cylinder', sx=2.6, sy=1.2, sz=2.6)
    e.obj('block', x, y, 1.9, color=PIEDRA, shape='cylinder', sx=0.7, sy=3.4, sz=0.7)

def pagoda(e, x, y, pisos=3):
    e.obj('platform', x, y, color=PIEDRA2, length=11, width=11, height=1.0)
    z, w = 1.0, 7.6
    for k in range(pisos):
        e.obj('block', x, y, z, color='#e8dcc0', shape='box', sx=w, sy=2.2, sz=w)
        e.obj('block', x, y, z + 2.2, color=TEJA, shape='box', sx=w + 2.6, sy=0.45, sz=w + 2.6)
        e.obj('block', x, y, z + 2.65, color=TEJA, shape='cone', sx=w + 2.0, sy=1.1, sz=w + 2.0)
        z += 3.75; w -= 1.2
    e.obj('block', x, y, z - 0.2, color=ORO, shape='cone', sx=0.9, sy=3.6, sz=0.9)

def estupa(e, x, y):
    e.obj('platform', x, y, color=PIEDRA, length=9, width=9, height=1.0)
    e.obj('block', x, y, 1.0, color='#f4f0e6', shape='sphere', sx=7.2, sy=6.4, sz=7.2)
    e.obj('block', x, y, 6.0, color=ORO, shape='cone', sx=1.8, sy=4.6, sz=1.8)

def buda(e, x, y):
    e.obj('platform', x, y, color=PIEDRA, length=7, width=7, height=0.5)
    e.obj('block', x, y, 0.5, color='#e8a8b8', shape='cylinder', sx=5.4, sy=0.8, sz=5.4)          # la flor de loto
    e.obj('block', x, y, 1.3, color=ORO, shape='box', sx=4.0, sy=1.0, sz=2.6)                        # las piernas cruzadas
    e.obj('block', x, y, 2.3, color=ORO, shape='box', sx=2.6, sy=2.6, sz=1.8)                        # el torso
    e.obj('block', x, y, 4.9, color=ORO, shape='sphere', sx=1.7, sy=1.9, sz=1.7)                     # la cabeza

def crear():
    e = Escena('templo_budista', 'Naturaleza', 'Templo budista con fuentes')
    e.piso('Césped', tam=40, color='#5e9a4a', color2='#4f8a3c')
    e.cielo('Montañas (día)', ground='#7fae6a', silColor='#6f84a0', silFog=0.7)

    # el camino de losas desde el centro hasta el templo
    for i in range(5): e.obj('platform', 0, 11 + i * 4.8, color='#a29d90', length=5.2, width=2.2, height=0.2)
    for sg in (-1, 1):
        for y in (13, 27): e.obj('lamp', sg * 3.2, y, color='#cfc9b8', color2='#807b70', height=3.0, shadeW=1.2, shadeH=0.9, power=0.8)   # faroles de piedra

    # el templo principal
    TY = 40
    e.obj('platform', 0, TY, color=PIEDRA2, length=20, width=11, height=1.6)
    e.obj('stairs', 0, TY - 9.5, color=PIEDRA, steps=4, rise=0.4, run=1.2, width=6)
    for i in range(5): e.obj('column', -8 + 4 * i, TY - 4.5, 1.6, color=ROJO, color2=ROJO, height=6.5, radius=0.5, shaft='round', ends=False)
    e.obj('block', 0, TY, 1.6, color='#e8dcc0', shape='box', sx=18, sy=6.5, sz=8)
    e.obj('block', 0, TY - 4.0, 1.6, color=MADERA, shape='box', sx=3.4, sy=4.6, sz=0.5)            # la puerta
    e.obj('block', 0, TY, 8.1, color=TEJA, shape='box', sx=20, sy=0.5, sz=11)
    for sg in (-1, 1): e.obj('block', sg * 5.3, TY, 8.6, sg * 90, color=TEJA, shape='wedge', sx=11.5, sy=3.4, sz=10.6)
    e.obj('block', 0, TY, 12.0, color=ORO, shape='sphere', sx=1.0, sy=1.0, sz=1.0)
    e.obj('brazier', 0, TY - 11.5, color='#3a3836', color2='#c8421a', color3='#ff9a2e', height=1.6, width=1.4)   # el incienso

    pagoda(e, -26, 30)
    estupa(e, 26, 30)
    buda(e, 0, 22)

    # las fuentes y el estanque de lotos
    fuente(e, -15, 13); fuente(e, 15, 13)
    e.obj('platform', 22, 4, color=PIEDRA2, length=13, width=10, height=0.5)
    e.obj('water', 22, 4, 0.4, color='#3f8fa8', color2='#f0f6f6', width=12, depth=9, waves=0.03, freq=1.2, speed=0.8, foam=True, opacity=0.85)
    for x, y in ((19.5, 2.5), (21.5, 6.0), (24.5, 3.0), (25.5, 6.0)):
        e.obj('flower', x, y, 0.5, color='#f0a0c0', color2='#4f8a3f', color3='#f2c230', height=0.5, head=0.6, petals=9)
    e.obj('turtle', 23, 4.5, 0.45, yaw=40)
    e.obj('turtle', -21, 5, 0.1, yaw=-30, color='#5f7d3a')

    # naturaleza alrededor: cerezos, pinos, bambú, rocas y arbustos
    for x, y in ((-12, 26), (12, 27), (-34, 12), (34, 14)):
        e.obj('tree', x, y, yaw=x * 7, color='#f0b6c8', color2='#4a3a30', height=9, crown=4, trunk=0.55, puffs=5)
    for x, y in ((-36, 28), (36, 26), (-20, 52), (20, 52), (-36, 42), (36, 42)):
        e.obj('pine', x, y, color='#2f6b45', color2='#5e4630', height=14, width=3.2, layers=4)
    for cx, cy in ((-33, 20), (-17, 46), (17, 46), (33, 38)):                                         # matas de bambú
        for k in range(3):
            a = k * 2.1
            e.obj('column', cx + math.cos(a) * 1.3, cy + math.sin(a) * 1.3, color='#6fa84a', color2='#6fa84a', height=11 + (k % 3), radius=0.3, shaft='round', ends=False)
    e.disperso('rock', 5, 14, 36, escala=(0.8, 1.5), color='#7a7a74', size=2.4, squash=0.65, irreg=0.7, seed=8)
    e.disperso('bush', 6, 12, 36, escala=(0.7, 1.1), color='#3f7a3a', width=2.4, height=1.3, masses=4)

    e.camaras_base(general=((0, -50, 20), (0, 20, 6), 56), esquina=((34, -40, 22), (0, 22, 4), 52),
                   extra=[('Las fuentes', (0, -4, 6), (0, 14, 2), 60), ('El templo', (13, 6, 5), (0, 40, 6), 54), ('El estanque', (4, -6, 6), (22, 4, 0.5), 56)])
    return e
