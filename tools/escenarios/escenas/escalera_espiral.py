from lib import Escena

# Escalera en espiral rectangular: dos vueltas completas alrededor del centro libre (donde están los avatares),
# de 0 a 30 de altura. Ocho tramos (uno por lado del rectángulo, en sentido antihorario visto desde arriba) unidos por
# ocho descansillos en las esquinas, que se apoyan en cuatro columnas dobles. Cada tramo sube 3,75 (12 peldaños de 0,3125).
#
# Giro de una escalera: a yaw 0 sube hacia +Y; yaw −90 sube hacia +X, 90 hacia −X y 180 hacia −Y.

A, B = 15, 12        # semiancho y semifondo del rectángulo (por el eje de la escalera)
W = 4                # ancho de la escalera y lado de los descansillos
N, RISE = 12, 0.3125 # peldaños por tramo y alto de cada uno
H = N * RISE         # lo que sube cada tramo (3,75)
TRAMOS = 8           # dos vueltas
GRUESO = 0.5         # espesor de los descansillos

# (centro del tramo, giro, largo útil del lado) y la esquina donde termina cada lado
LADOS = [((0, -B), -90, 2 * A - W, (A, -B)),
         ((A, 0), 0, 2 * B - W, (A, B)),
         ((0, B), 90, 2 * A - W, (-A, B)),
         ((-A, 0), 180, 2 * B - W, (-A, -B))]


def crear():
    e = Escena('escalera_espiral', 'Estilizados', 'Escalera en espiral rectangular')
    e.registro = True
    e.piso('Hormigón', tam=40, forma='disc', borde='fade')
    e.cielo('Montañas (día)')

    # columnas de las esquinas, de suelo a la altura del último descansillo de cada una
    e.etapa('Columnas')
    tope = {}
    for k in range(TRAMOS):
        esq = LADOS[k % 4][3]
        tope[esq] = (k + 1) * H - GRUESO
    for (x, y) in tope: e.obj('column', x, y, 0, color='#8d8a84', color2='#6f6c66', height=16, radius=0.7, shaft='square', ends=True)
    for (x, y), t in tope.items(): e.obj('column', x, y, 16, color='#8d8a84', color2='#6f6c66', height=t - 16, radius=0.7, shaft='square', ends=True)

    # los tramos y sus descansillos, de abajo arriba
    for k in range(TRAMOS):
        if k == 0: e.etapa('Primera vuelta')
        if k == 4: e.etapa('Segunda vuelta')
        (cx, cy), giro, largo, esq = LADOS[k % 4]
        tono = '#%02x%02x%02x' % (196 - 6 * k, 178 - 4 * k, 150 + 4 * k)                   # de arena cálida a gris azulado según sube
        e.obj('stairs', cx, cy, k * H, yaw=giro, color=tono, steps=N, rise=RISE, run=round(largo / N, 3), width=W)
        top = (k + 1) * H
        if k == TRAMOS - 1:
            e.etapa('Cumbre')
            e.obj('platform', esq[0], esq[1], top - GRUESO, color='#d8d2c6', length=8, width=8, height=GRUESO)
        else:
            e.obj('platform', esq[0], esq[1], top - GRUESO, color='#a8a296', length=W, width=W, height=GRUESO)
        if k % 2 == 1 and k < TRAMOS - 1:                                                 # un brasero en los descansillos de las vueltas
            e.obj('brazier', esq[0], esq[1] + (1.1 if esq[1] < 0 else -1.1), top, color='#3a3a3e', color2='#ff9a2e', height=2, width=1.2, on=True)

    # la cumbre: vallas alrededor del último descansillo (de 8 × 8) y una antorcha
    top = TRAMOS * H
    px, py = LADOS[(TRAMOS - 1) % 4][3]
    for dx, dy, giro in ((0, -4, 0), (0, 4, 0), (-4, 0, 90)):
        e.obj('fence', px + dx, py + dy, top, yaw=giro, color='#6e5232', length=8, height=1.6, rails=2)
    e.obj('torch', px - 3.4, py + 3.4, top, color='#5a3a22', height=5, on=True)

    # árboles alrededor, fuera de la torre
    e.disperso('pine', 14, 26, 38, escala=(0.9, 1.3), colores=['#2f5a36', '#3a6a40'], color2='#5a4632', height=14, width=3, layers=5)
    e.disperso('rock', 6, 24, 36, escala=(0.8, 1.5), color='#7a7a72', size=2.2, squash=0.6, irreg=0.6, seed=4)

    e.camaras_base(general=((0, -78, 24), (0, 0, 14), 55), esquina=((50, -48, 34), (0, 0, 13), 55),
                   extra=[('La cumbre', (-6, -34, 36), (-15, -12, 30), 56), ('Desde abajo', (0, -3, 1.6), (0, 0, 26), 70),
                          ('Cenital', (0, -4, 80), (0, 0, 0), 55), ('La torre', (40, -4, 20), (0, 0, 15), 55)])
    return e
