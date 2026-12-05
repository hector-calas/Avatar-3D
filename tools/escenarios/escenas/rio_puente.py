from lib import Escena

def crear():
    e = Escena('rio_puente', 'Naturaleza', 'Río con puente')
    e.piso('Césped', tam=40)
    e.cielo('Colinas', ground='#7a9a5a', clouds=0.5)
    e.obj('water', 0, 22, color='#2f7fa8', color2='#e8f2f4', width=60, depth=10, waves=0.1, freq=1.1, speed=1, flow=0, foam=True, opacity=0.85)   # el río, detrás del centro
    BY = 22                                                                                 # puente de madera sobre el río
    e.obj('block', 0, BY, 1.4, color='#8a6a3f', shape='box', sx=7, sy=0.4, sz=16)
    for sx in (-3.3, 3.3):
        e.obj('block', sx, BY, 1.8, color='#6e5030', shape='box', sx=0.25, sy=1.1, sz=16)
        for dy in (-7.5, -2.5, 2.5, 7.5): e.obj('block', sx, BY + dy, 1.8, color='#6e5030', shape='box', sx=0.35, sy=1.6, sz=0.35)
    for dy in (-7.2, 7.2):
        for sx in (-2.8, 2.8): e.obj('block', sx, BY + dy, color='#7a7a74', shape='cylinder', sx=0.8, sy=1.4, sz=0.8)
    e.obj('platform', 0, 11.5, color='#8a6a3f', length=7, width=3.4, height=0.3, yaw=0)    # rampa de acceso
    e.disperso('rock', 10, 10, 36, escala=(0.7, 1.4), color='#8a867a', size=2.2, squash=0.6, irreg=0.5, seed=5, evitar=(15, 165, 32))
    e.disperso('tree', 9, 27, 40, escala=(0.9, 1.3), colores=['#4f8a3f', '#5c9a48'], color2='#5a4632', height=13, crown=5, trunk=0.85, puffs=4, evitar=(15, 165, 32))
    e.disperso('bush', 10, 12, 30, escala=(0.8, 1.2), color='#4a7a3a', width=2.6, height=1.4, masses=4, evitar=(15, 165, 32))
    e.disperso('flower', 14, 11, 30, escala=(0.9, 1.3), colores=['#f2c230', '#f4f0e6', '#e85a8a'], color2='#4f7a3a', height=1.4, head=0.45, petals=6, evitar=(15, 165, 32))
    for x, y in ((-14, 17), (16, 18)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#f2f0e8', color2='#d9402f', color3='#e0a53a', size=1.0, beak=1, tail=1)
    e.camaras_base(general=((0, -60, 26), (0, 6, 3), 46), esquina=((40, -42, 24), (0, 8, 3), 48), extra=[('El puente', (-18, -2, 5), (0, 22, 2), 55)])
    return e
