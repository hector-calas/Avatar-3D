from lib import Escena

def crear():
    e = Escena('calle_noche', 'Ciudades_e_Historia', 'Calle de ciudad de noche')
    e.piso('Losas oscuras', tam=40, color='#2a2c34', grout='#15161b', tile=4)
    e.cielo('Ciudad (noche)')
    e.luz('Noche', ambient=1.0, keyInt=1.6, fillInt=0.6, skyColor='#6a78b8')
    cols = ['#2a3042', '#3a2a38', '#2f3a4a', '#33323f', '#2a3a3a', '#3a3340']
    for sg in (-1, 1):                                                                       # edificios a los dos lados de la calle
        for k, y in enumerate((-16, 3, 22)):
            alto = e.rng.choice([14, 17, 20, 16]); x = sg * 27
            e.obj('block', x, y, color=cols[(k + (sg > 0) * 3) % 6], shape='box', sx=14, sy=alto, sz=16)
            for h in (3.5, 8, 12.5):                                                          # ventanas encendidas
                for dy in (-4, 4):
                    if e.rng.random() < 0.7: e.obj('block', x - sg * 7.1, y + dy, h, color='#f2c860', shape='box', sx=0.2, sy=1.6, sz=1.6, glow=1.0)
    for sg in (-1, 1):
        for y in (-18, 0, 18): e.obj('platform', sg * 14, y, color='#4a4c56', length=18.6, width=3, height=0.2, yaw=90)   # aceras
    for sg in (-1, 1):
        for y in (-22, -6, 10, 26): e.obj('lamp', sg * 14.6, y, color='#f2c070', color2='#1e2024', height=8, shadeW=1.6, shadeH=1.2)
    e.obj('car', -9, -22, yaw=8, color='#2c6fb7', kind='sedan', lights=True); e.obj('car', 8, -26, yaw=180, color='#c8352b', kind='hatch')
    e.obj('bus', -6, 31, yaw=180, color='#e8b02a'); e.obj('car', 9, 20, yaw=0, color='#2a2a30', kind='sport', lights=True); e.obj('bicycle', 13, -4, yaw=90)
    for x, y in ((-15, -10), (15, 6)): e.obj('bench', x, y, yaw=90 if x < 0 else -90, color='#4a4036', color2='#1e2024', length=5, back=True)
    for x, y in ((-14.5, 14), (14.5, -14), (-14.5, -2), (14.5, 22)): e.obj('tree', x, y, color='#3f6a3a', color2='#4a3a30', height=8, crown=3, trunk=0.5, puffs=3)
    e.camaras_base(general=((0, -52, 16), (0, 10, 8), 54), esquina=((10, -44, 14), (0, 10, 4), 52), extra=[('La calle', (0, -30, 4), (0, 30, 8), 60)])
    return e
