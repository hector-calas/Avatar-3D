from lib import Escena

def crear():
    e = Escena('puerto_deportivo', 'Vehiculos', 'Puerto deportivo')
    e.piso('Hormigón', tam=40)
    e.cielo('Atardecer', ground='#8a8a90', clouds=0.3)
    e.obj('water', 0, 34, color='#2f7fa8', color2='#f0f4f2', width=60, depth=36, waves=0.06, freq=0.9, speed=0.8, flow=90, foam=True, opacity=0.88)
    for x in (-24, -12, 0, 12, 24): e.obj('block', x, 27, 0.7, color='#8a6a3f', shape='box', sx=2.4, sy=0.3, sz=22)  # pantalanes
    e.obj('block', 0, 14.5, 0.7, color='#8a6a3f', shape='box', sx=50, sy=0.3, sz=3)
    kinds = [('sail', '#f2f0e8', 24, '#c43b2f'), ('motor', '#e8b02a', 16, '#2c6fb7'), ('sail', '#2c6fb7', 21, '#f2ead0'), ('row', '#a8441f', 12, '#f2ead0'),
             ('motor', '#f2f0e8', 18, '#2a2a2e'), ('sail', '#c43b2f', 22, '#f2ead0'), ('row', '#2f6a4a', 12, '#f2ead0'), ('sail', '#e8e8e8', 20, '#2a6fb7')]
    xs = (-18, -6, 6, 18)
    for i, (kind, c, L, c2) in enumerate(kinds):
        x = xs[i % 4]; y = 28 + (i // 4) * 12 + (4 if i % 2 else 0)
        if i // 4 == 1: x += 0
        if i >= 4: continue
        e.obj('boat', x, y, 0.2, yaw=180 + (i - 1.5) * 4, color=c, color2=c2, color3='#5a3a20', kind=kind, length=L)
    e.obj('boat', 36, 30, 0.2, yaw=-120, color='#2c6fb7', color2='#f2ead0', color3='#5a3a20', kind='sail', length=24)
    e.obj('boat', -38, 26, 0.2, yaw=80, color='#f2f0e8', color2='#c43b2f', color3='#5a3a20', kind='motor', length=18)
    for x in (-30, -18, -6, 6, 18, 30): e.obj('lamp', x, 12, color='#fff0c8', color2='#2a2a2e', height=7, shadeW=1.3, shadeH=0.9)
    e.obj('block', 32, 0, color='#d6d2c6', shape='box', sx=12, sy=7, sz=8)                       # capitanía
    e.obj('block', 32 - 3.2, 0, 7, -90, color='#a8441f', shape='wedge', sx=9, sy=3.4, sz=6.4)
    e.obj('block', 32 + 3.2, 0, 7, 90, color='#a8441f', shape='wedge', sx=9, sy=3.4, sz=6.4)
    e.obj('car', -32, -6, yaw=90, color='#2c7be5', kind='sedan'); e.obj('bicycle', -26, 6, yaw=30); e.obj('bicycle', -24, 8, yaw=50)
    for x, y in ((24, 8), (27, 10), (22, 11)): e.obj('block', x, y, color='#8a6a3f', shape='box', sx=2, sy=1.6, sz=2, yaw=e.rng.uniform(-30, 30))
    for x, y in ((-10, 16), (4, 15), (14, 16), (30, 18)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#f6f6f2', color2='#9a9a9a', color3='#e0a53a', size=1.0, beak=1, tail=1)
    e.camaras_base(general=((0, -58, 22), (0, 22, 3), 50), esquina=((-44, -36, 20), (4, 24, 3), 54), extra=[('Los pantalanes', (0, 8, 6), (0, 32, 2), 60)])
    return e
