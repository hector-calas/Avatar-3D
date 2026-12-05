import math
from lib import Escena

def crear():
    e = Escena('jardin_zen', 'Naturaleza', 'Jardín zen')
    e.piso('Arena', tam=34, color='#e6d9b8', color2='#d4c49c')
    e.cielo('Montañas (día)', ground='#cfc4a4', silColor='#8a9ab0', silFog=0.8)
    for cx, cy, rs in ((-15, 13, (5, 3.2, 2.2)), (17, -11, (4.4, 2.6, 2)), (-19, -9, (3.6, 2.4, 1.8))):   # grupos de rocas
        for k, s in enumerate(rs): e.obj('rock', cx + k * 2.2 - 2, cy + (k % 2) * 1.8, yaw=k * 70, color='#7a7a74', size=s, squash=0.7, irreg=0.7, seed=5 + k)
    for x, y in ((-21, 19), (21, 17), (-23, -15), (19, -19)):                                              # cerezos en flor
        e.obj('tree', x, y, yaw=x * 7, color='#f0b6c8', color2='#4a3a30', height=8.5, crown=3.8, trunk=0.5, puffs=5)
    for i in range(9):                                                                                     # camino de losas alrededor
        a = math.radians(205 + 11 * i); e.obj('platform', math.cos(a) * 14.5, math.sin(a) * 14.5, yaw=math.degrees(a), color='#9a978c', length=2, width=1.8, height=0.2)
    for x, y in ((-11, 17), (12, 19), (24, -3), (-24, 6)): e.obj('lamp', x, y, color='#d8d2c0', color2='#8a8a84', height=3.4, shadeW=1.3, shadeH=0.9)
    for x, y, yw in ((0, 30, 0), (-29, 6, 90), (29, 6, 90)): e.obj('fence', x, y, yaw=yw, color='#b9a85a', length=26, height=3, spacing=1.2, rails=2, postT=0.18)
    TX, TY = 21, 22                                                                                        # una pequeña casa de té
    e.obj('platform', TX, TY, color='#8a6a3f', length=9, width=7, height=0.8)
    for dx in (-3.6, 3.6):
        for dy in (-2.6, 2.6): e.obj('column', TX + dx, TY + dy, 0.8, color='#6a4a2f', color2='#6a4a2f', height=5.5, radius=0.3, shaft='square', ends=False)
    e.obj('block', TX, TY, 6.3, color='#4a4036', shape='cone', sx=11, sy=2.8, sz=9)
    e.disperso('bush', 8, 14, 28, escala=(0.6, 1.0), color='#3f7a3a', width=2.4, height=1.3, masses=4)
    e.camaras_base(general=((0, -46, 15), (0, 8, 4), 54), esquina=((26, -40, 30), (0, 6, 3), 52), extra=[('Las rocas', (2, -2, 3.5), (-15, 13, 2), 56)])
    return e
