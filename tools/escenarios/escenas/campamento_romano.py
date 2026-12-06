import math
from lib import Escena

# Castra romana: recinto rectangular de empalizada con torres, dos puertas (la «praetoria» al frente y la
# «decumana» al fondo), el pretorio del comandante al fondo, el águila (estandarte) en el eje, tiendas de
# los contubernios en dos bandas, fogatas, caballos, almacén y postes de entrenamiento. Los avatares
# están en el «campo de desfile» del centro (radio 9 libre). Ejes: X derecha, Y hacia dentro.

MADERA, MADERA2 = '#8a6a42', '#6e5232'
CUERO, CUERO2 = '#d9c79a', '#c4b184'
ROJO = '#8e2c26'
ORO = '#d8b13a'


def tienda(e, x, y, yaw, ancho, fondo, alto, color):
    """Tienda de cumbrera: dos cuñas que se juntan en la cresta. `ancho` es de lado a lado; `fondo`, a lo largo de la cumbrera."""
    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    for sg in (-1, 1):
        px, py = x + sg * ancho / 4 * c, y + sg * ancho / 4 * s
        e.obj('block', px, py, 0, yaw + sg * 90, color=color, shape='wedge', sx=fondo, sy=alto, sz=ancho / 2 + 0.1)


def torre(e, x, y):
    e.obj('block', x, y, 0, color=MADERA, shape='box', sx=3.6, sy=8, sz=3.6)
    e.obj('block', x, y, 8, color=ROJO, shape='cone', sx=4.8, sy=3, sz=4.8)


def estandarte(e, x, y, alto, color=ROJO, oro=True):
    e.obj('column', x, y, color=MADERA2, color2=MADERA2, height=alto, radius=0.3, shaft='round', ends=False)
    e.obj('block', x, y - 0.05, alto - 3.2, color=color, shape='box', sx=1.6, sy=2.2, sz=0.2)
    if oro: e.obj('block', x, y, alto, color=ORO, shape='sphere', sx=0.9, sy=0.9, sz=0.9)


def crear():
    e = Escena('campamento_romano', 'Ciudades_e_Historia', 'Campamento militar romano')
    e.registro = True   # también se escribe Registros/campamento_romano.json: el campamento levantándose paso a paso
    e.piso('Tierra', tam=38, forma='square', borde='fade', color='#a58c63', color2='#8a7450', contrast=0.55)
    e.cielo('Colinas', ground='#8a8f5a')

    e.etapa('Empalizada')
    # empalizada: x de −30 a 30, y de −26 a 30; las dos puertas (frente y fondo) tienen un hueco de unos 9
    for yy in (-26, 30):
        for sg in (-1, 1):
            e.obj('wall', sg * 18.25, yy, color=MADERA, color2=MADERA2, length=23.5, height=5, thick=0.8, hole='none')
    for xx in (-30, 30):
        for yy in (-12, 16):
            e.obj('wall', xx, yy, yaw=90, color=MADERA, color2=MADERA2, length=28, height=5, thick=0.8, hole='none')
    e.etapa('Torres y puerta')
    for x, y in ((-30, -26), (30, -26), (-30, 30), (30, 30), (-6.5, -26), (6.5, -26)): torre(e, x, y)
    e.obj('block', 0, -26, 8, color=MADERA, shape='box', sx=9.4, sy=1.2, sz=1.4)          # dintel de la puerta pretoria
    for sg in (-1, 1): e.obj('torch', sg * 4.2, -29.2, color='#5a3a22', height=4, on=True)  # antorchas de la puerta

    e.etapa('Pretorio y estandartes')
    # pretorio: la tienda del comandante, sobre un entarimado, con sus estandartes
    e.obj('platform', 0, 23, color='#7a5a38', length=14, width=11, height=0.4)
    tienda(e, 0, 23, 0, 12, 9, 5.5, ROJO)
    for sg in (-1, 1):
        e.obj('brazier', sg * 8.5, 16.5, color='#3a3a3e', color2='#ff9a2e', height=2, width=1.4, on=True)
    estandarte(e, 0, 13, 9.5, ROJO)                                                         # el águila, en el eje del campo de desfile
    for sg in (-1, 1): estandarte(e, sg * 5, 16, 7, '#5a2a8a')

    e.etapa('Tiendas y fogatas')
    # tiendas de los contubernios: dos bandas de tiendas a cada lado
    for xx in (-23, -15, 15, 23):
        for yy in (-18, -11, 12):
            if xx == -23 and yy == 12: continue                                              # ahí van los caballos
            tienda(e, xx, yy, 0, 4.4, 6, 3.2, CUERO if (xx + yy) % 2 else CUERO2)
    for x, y in ((-19, -2), (19, -2), (11, 10)):                                              # fogatas
        e.obj('campfire', x, y, color='#6a6a64', color2='#5a3a22', color3='#ff9a2e', size=1.2)

    e.etapa('Caballos, almacén y entrenamiento')
    # caballos, con su valla
    e.obj('fence', -27.6, 14, yaw=90, color=MADERA, length=12, height=2, rails=2)
    e.obj('horse', -24, 11, yaw=70, color='#7a4a2a', color2='#2a1a12', size=1.2)
    e.obj('horse', -24, 17, yaw=110, color='#c9c1b0', color2='#6a625a', size=1.2)

    # almacén: cajas y barriles
    for x, y, lf in ((24, 18, 0), (26.4, 17.2, 0), (25.2, 17.6, 1.5), (24.5, 22, 0)):
        e.obj('block', x, y, lf, yaw=e.rng.uniform(-20, 20), color='#a07a4a', shape='box', sx=1.6, sy=1.5, sz=1.6)
    for x, y in ((21.5, 22.5), (22.8, 24.4), (27, 22.5), (26.2, 25.2)):
        e.obj('block', x, y, 0, color='#7a5232', shape='cylinder', sx=1.3, sy=1.8, sz=1.3)

    # postes de entrenamiento (palus)
    for y in (-17, -21): e.obj('makiwara', 8, y, color='#8a6a42', color2='#c9a56a', height=5.5, width=0.8)

    e.etapa('Bosque alrededor')
    # monte fuera de la empalizada
    pts = [(-34, -33), (-21, -35), (-12, -36), (13, -36), (22, -35), (34, -34), (35, -14), (35, 4), (35, 24), (-35, -14), (-35, 6), (-35, 25), (-18, 35), (4, 35), (22, 35)]
    for k, (x, y) in enumerate(pts):
        e.obj('pine', x, y, color='#2f5a36', color2='#5a4632', height=13 + (k % 3) * 2, width=3, layers=5)
    for x, y in ((-33, -29), (36, 10), (-36, 30), (15, -36)): e.obj('rock', x, y, color='#7a7a72', size=2.2, squash=0.6, irreg=0.6, seed=k_seed(x))

    e.camaras_base(general=((0, -64, 28), (0, 6, 2), 52), esquina=((46, -44, 26), (0, 4, 2), 52),
                   extra=[('La puerta', (0, -46, 5), (0, -20, 4), 56), ('El pretorio', (-7, 0, 4.5), (0, 23, 4.5), 55),
                          ('Torre', (-24, -18, 13), (10, 8, 1), 60), ('Cenital', (0, -34, 62), (0, 2, 0), 60)])
    return e


def k_seed(x):
    return int(abs(x)) % 20 + 1
