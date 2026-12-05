import math
from lib import Escena

def crear():
    e = Escena('campamento_noche', 'Naturaleza', 'Campamento de noche')
    e.piso('Tierra', tam=40, color='#4a3a2a', color2='#33281c')
    e.cielo('Noche', ground='#0f1428')
    e.luz('Noche', ambient=0.45, keyInt=0.8, fillInt=0.3, skyColor='#4a5a9a')
    for ang, c in ((105, '#d9702f'), (150, '#4f8a4f'), (205, '#3a6fb0')):                                  # tres tiendas de campaña
        a = math.radians(ang); x, y = math.cos(a) * 17, math.sin(a) * 17
        e.obj('block', x, y, yaw=ang, color=c, shape='cone', sx=7, sy=5, sz=7)
        e.obj('lamp', x + 4.2, y - 2.5, color='#f2c070', color2='#2a2a2e', height=1.6, shadeW=0.9, shadeH=0.7)
    FX, FY = 12, 9                                                                                         # la hoguera encendida
    e.obj('campfire', FX, FY, color='#6a6a64', color2='#5a3a22', color3='#ff9a2e', size=1.4)
    for ang in (40, 160, 280):
        a = math.radians(ang); e.obj('log', FX + math.cos(a) * 4, FY + math.sin(a) * 4, yaw=ang + 90, color='#6e5035', color2='#c9a56a', length=4, radius=0.55, pose='lying')
    e.obj('chair', 7, 14, yaw=-130, color='#3a5a8a', color2='#2a2a2e', height=1.4, width=1.6, backH=2, legs='four')
    e.obj('lamp', 9.8, 5.5, color='#f2c070', color2='#2a2a2e', height=2.4, shadeW=1.0, shadeH=0.8)
    e.disperso('pine', 26, 20, 38, escala=(0.9, 1.35), colores=['#1f3f2e', '#27503a'], color2='#3a2a1e', height=16, width=3.2, layers=5)
    e.disperso('rock', 8, 13, 34, escala=(0.8, 1.6), color='#6a6a64', size=2.4, squash=0.6, irreg=0.6, seed=9)
    e.disperso('bush', 8, 12, 30, escala=(0.8, 1.2), color='#2a4a2a', width=2.6, height=1.4, masses=4)
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('La hoguera', (2, -3, 3), (12, 9, 1.5), 56)])
    return e
