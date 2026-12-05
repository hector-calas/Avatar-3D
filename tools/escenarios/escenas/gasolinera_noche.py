from lib import Escena

def crear():
    e = Escena('gasolinera_noche', 'Vehiculos', 'Gasolinera de noche')
    e.piso('Losas oscuras', tam=40)
    e.cielo('Noche', ground='#101420')
    e.luz('Noche', ambient=0.8, keyInt=1.0, fillInt=0.4, skyColor='#5a6aa8')
    for x in (-14, 0, 14):                                                           # marquesina
        for y in (14, 26): e.obj('column', x, y, color='#e8e8ea', color2='#c8352b', height=12, radius=0.5, shaft='square', ends=False)
    for x in (-10, 10): e.obj('block', x, 20, 12, color='#e8e8ea', shape='box', sx=20, sy=0.8, sz=16)
    for x in (-10, 10): e.obj('block', x, 20, 11.9, color='#c8352b', shape='box', sx=20, sy=0.2, sz=16.4)
    for x in (-5.5, 5.5):                                                            # surtidores
        e.obj('platform', x, 20, color='#6a6a70', length=2.4, width=7, height=0.5, yaw=90)
        e.obj('block', x, 20, 0.5, color='#d9d9dc', shape='box', sx=1.6, sy=4.2, sz=2)
        e.obj('block', x, 20, 3.9, color='#7ad87a', shape='box', sx=1.4, sy=0.9, sz=2.04, glow=1.1)
    for x, y in ((-3, 15), (3, 25), (-3, 25), (3, 15)): e.obj('lamp', x, y, 10.6, color='#fff0c8', color2='#2a2a2e', height=1.2, shadeW=1.4, shadeH=0.6, power=1.1)
    e.obj('car', -12, 20, yaw=180, color='#2c7be5', kind='hatch', lights=True)
    e.obj('car', 12.5, 19, yaw=0, color='#e8b02a', kind='sedan')
    e.obj('block', 0, 38, color='#d6d2c6', shape='box', sx=24, sy=8, sz=8)               # tienda
    e.obj('block', 0, 38, 8, color='#c8352b', shape='box', sx=25, sy=0.8, sz=9)
    for x in (-8, 0, 8): e.obj('block', x, 33.9, 2.2, color='#ffe9a8', shape='box', sx=5, sy=3.4, sz=0.2, glow=1.0)
    e.obj('truck', 32, 10, yaw=120, color='#2f6a4a', color2='#d8d4c8', length=30)
    e.obj('column', -26, 14, color='#d9d9dc', color2='#d9d9dc', height=16, radius=0.4, shaft='round', ends=False)   # el cartel de precios
    e.obj('block', -26, 14, 14, color='#ffd34a', shape='box', sx=6, sy=5, sz=0.6, glow=1.2)
    e.obj('bicycle', 20, 6, yaw=-40)
    e.disperso('bush', 8, 22, 36, escala=(0.8, 1.2), color='#2a4a2a', width=2.2, height=1.4, masses=3, sector=(180, 360))
    e.camaras_base(general=((0, -58, 22), (0, 18, 5), 50), esquina=((34, -38, 18), (0, 20, 5), 52), extra=[('Los surtidores', (-6, -2, 3), (0, 20, 3), 62)])
    return e
