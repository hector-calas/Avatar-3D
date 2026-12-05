from lib import Escena

def crear():
    e = Escena('plaza_skatepark', 'Ciudades_e_Historia', 'Plaza y skatepark')
    e.piso('Hormigón', tam=36)
    e.cielo('Día', clouds=0.45)
    ok = ['#e8e8ea', '#d8d8dc']
    for x, y, yw, c in ((-17, 6, 90, '#e5502c'), (17, 8, -90, '#2c7be5'), (-9, 20, 0, '#2ca56a'), (9, -17, 180, '#e5b02c')):    # rampas
        e.obj('block', x, y, yaw=yw, color=c, shape='wedge', sx=10, sy=2.6, sz=7)
    e.obj('block', 0, 21, color='#bfbfc4', shape='box', sx=9, sy=1.6, sz=5)                    # cajón con escaleras
    e.obj('stairs', 0, 17, yaw=180, color='#bfbfc4', steps=4, rise=0.4, run=1.1, width=6)
    e.obj('block', -20, -12, color='#e85a8a', shape='box', sx=7, sy=1.2, sz=5)
    e.obj('block', 20, -14, color='#2cb8c9', shape='box', sx=7, sy=1.2, sz=5)
    e.obj('fence', -14, -22, color='#d8d8da', length=10, height=1.2, spacing=3, rails=1, postT=0.2)       # barandillas
    e.obj('fence', 14, 22, color='#d8d8da', length=10, height=1.2, spacing=3, rails=1, postT=0.2)
    e.obj('wall', 0, 32, color='#4a90e2', length=30, height=7, thick=0.6)                      # muro de graffiti
    for x, c in zip((-12, -4, 4, 12), ('#f2c230', '#e5502c', '#2ca56a', '#e85a8a')): e.obj('block', x, 31.6, 2, color=c, shape='box', sx=5, sy=3.4, sz=0.2)
    for x, y in ((-22, 14), (22, 0), (-8, -24), (8, 26)): e.obj('bench', x, y, yaw=90 if x < 0 else -90, color='#8a5a35', color2='#2b2b30', length=5, back=True)
    for x, y in ((-26, 24), (26, 24), (-27, -18), (27, -20)): e.obj('lamp', x, y, color='#e8e0c0', color2='#2a2a2e', height=9, shadeW=1.6, shadeH=1.1)
    for x, y in ((-24, 28), (24, 28), (30, 8), (-30, -2)): e.obj('tree', x, y, color='#4f8a3f', color2='#5a4632', height=10, crown=3.8, trunk=0.7, puffs=4)
    e.disperso('block', 6, 13, 30, colores=['#e5502c', '#2c7be5', '#e5b02c', '#2ca56a', '#e85a8a'], shape='box', sx=4, sy=1.1, sz=2.6)
    e.disperso('block', 4, 14, 32, colores=['#bfbfc4', '#a8a8ae'], shape='wedge', sx=6, sy=1.8, sz=4.4)
    e.camaras_base(general=((0, -50, 17), (0, 8, 4), 54), extra=[('Las rampas', (0, -8, 5), (0, 14, 2), 60)])
    return e
