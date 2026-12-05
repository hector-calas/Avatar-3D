from lib import Escena

def crear():
    e = Escena('costa_playa', 'Naturaleza', 'Costa y playa')
    e.piso('Arena', tam=40)
    e.cielo('Día', ground='#d8c690', clouds=0.35)
    e.obj('water', 0, 33, color='#1f8fbf', color2='#ffffff', width=60, depth=36, waves=0.22, freq=0.8, speed=1.2, flow=-90, foam=True, opacity=0.9)   # el mar
    for x, y, c in ((-17, 6, '#d9402f'), (19, 4, '#2c7be5')):                              # sombrillas
        e.obj('block', x, y, color='#e8e2d2', shape='cylinder', sx=0.2, sy=5, sz=0.2)
        e.obj('block', x, y, 4.6, color=c, shape='cone', sx=6, sy=1.5, sz=6)
    for x, y, c, yaw in ((-14, 3, '#f2c230', 20), (16, 1, '#e85a8a', -30), (-20, 9, '#2c7be5', 0)): e.obj('block', x, y, color=c, shape='box', sx=2, sy=0.2, sz=4.4, yaw=yaw)   # toallas
    e.obj('chair', 21, 8, yaw=-150, color='#d9402f', color2='#2a2a2e', height=1.4, width=1.6, backH=2, legs='four')
    e.disperso('rock', 9, 12, 34, escala=(0.8, 1.7), color='#8f8a7c', size=2.6, squash=0.6, irreg=0.6, seed=11, evitar=(10, 170, 52))
    e.disperso('bush', 10, 12, 30, escala=(0.8, 1.2), color='#6a8a3a', width=2.4, height=1.2, masses=3, evitar=(10, 170, 52))
    for x, y in ((-10, 14), (3, 15), (14, 13), (-5, 20)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#f6f6f2', color2='#9a9a9a', color3='#e0a53a', size=1.0, beak=1, tail=1)
    e.obj('boat', 12, 30, 0.2, yaw=-25, color='#f2f0e8', color2='#e03030', color3='#5a3a20', kind='sail', length=24)
    e.obj('boat', -16, 24, 0.2, yaw=40, color='#e8b02a', color2='#2c6fb7', color3='#5a3a20', kind='motor', length=16)
    e.obj('turtle', 8, 14, yaw=-80, color='#4a7a4a', color2='#c9b27a', color3='#2a2a2a', size=1.0)
    e.camaras_base(general=((0, -58, 22), (0, 12, 3), 48), esquina=((42, -38, 20), (0, 12, 3), 50), extra=[('Rompiente', (-6, -2, 2.2), (0, 22, 1), 62)])
    return e
