from lib import Escena

def crear():
    e = Escena('persecucion_noche', 'Vehiculos', 'Persecución de noche')
    e.piso('Losas oscuras', tam=40)
    e.cielo('Ciudad (noche)')
    e.luz('Noche', ambient=0.9, keyInt=1.3, fillInt=0.5, skyColor='#6a78b8')
    cols = ['#2a3042', '#3a2a38', '#2f3a4a', '#33323f', '#2a3a3a', '#3a3340']
    for sg in (-1, 1):
        for k, y in enumerate((-30, -10, 10, 30, 50)):
            x = sg * 25; alto = e.rng.choice([14, 18, 22, 16])
            e.obj('block', x, y, color=cols[(k + (sg > 0) * 3) % 6], shape='box', sx=14, sy=alto, sz=17)
            for h in (3.5, 8, 12.5):
                for dy in (-4, 4):
                    if h < alto - 2 and e.rng.random() < 0.6: e.obj('block', x - sg * 7.1, y + dy, h, color='#f2c860', shape='box', sx=0.2, sy=1.6, sz=1.6, glow=1.0)
        for y in (-36, -18, 18, 36): e.obj('lamp', sg * 15, y, color='#ffe2a0', color2='#1e2024', height=8, shadeW=1.6, shadeH=1.2)
    for y in range(-52, 60, 8):
        if abs(y) > 11: e.obj('block', 0, y, 0.2, color='#e8e0b0', shape='box', sx=0.4, sy=0.2, sz=3)
    e.obj('car', 4, 16, yaw=180, color='#2c7be5', kind='sport', lights=True)                      # los perseguidos
    e.obj('car', -5, 29, yaw=182, color='#c8352b', kind='sport', lights=True)
    e.obj('truck', 4, 50, yaw=180, color='#d8d4c8', color2='#2f6a4a', length=30)
    e.obj('car', 6, -17, yaw=176, color='#1a1a1e', kind='sedan', lights=True)                     # los que persiguen
    e.obj('car', -6, -27, yaw=184, color='#2a2a30', kind='pickup', lights=True)
    e.obj('motorcycle', -11, -14, yaw=180, color='#e8b02a', lights=True)
    e.obj('bus', -9, -46, yaw=180, color='#e8b02a')
    e.obj('car', 11, -42, yaw=0, color='#8a8a90', kind='hatch')                                    # tráfico en sentido contrario
    e.camaras_base(general=((14, -52, 14), (0, 14, 4), 54), esquina=((-20, -34, 10), (4, 16, 3), 58), extra=[('Desde el capó', (3, 6, 4), (0, 40, 3), 62), ('Detrás', (0, -44, 9), (0, 20, 3), 50)])
    return e
