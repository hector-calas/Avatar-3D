from lib import Escena

def crear():
    e = Escena('granja', 'Naturaleza', 'Granja')
    e.piso('Césped', tam=40)
    e.cielo('Colinas', ground='#7a9a5a', clouds=0.5)
    BX, BY = -22, 25                                                                       # el establo, con tejado a dos aguas
    e.obj('block', BX, BY, color='#a33b2b', shape='box', sx=14, sy=8, sz=10)
    e.obj('block', BX - 3.6, BY, 8, -90, color='#6b2a20', shape='wedge', sx=11, sy=4.4, sz=7.4)
    e.obj('block', BX + 3.6, BY, 8, 90, color='#6b2a20', shape='wedge', sx=11, sy=4.4, sz=7.4)
    e.obj('block', BX, BY - 5.05, color='#f2efe6', shape='box', sx=4, sy=5.5, sz=0.3)       # el portón
    e.obj('block', -10, 29, color='#c9c9c4', shape='cylinder', sx=5, sy=14, sz=5)             # el silo
    e.obj('block', -10, 29, 14, color='#6b6b70', shape='cone', sx=5.8, sy=3, sz=5.8)
    for x, y in ((-12, 15), (-9, 17), (-15, 12), (-6, 14.5), (-17, 17), (-13, 19)):           # pacas
        e.obj('block', x, y, color='#d9b44a', shape='cylinder', sx=2.4, sy=2, sz=2.4)
    for y, yaw, L in ((0, 0, 16), (16, 0, 16)): e.obj('fence', 23, y, yaw=yaw, color='#e8e2d2', length=L, height=2.2, spacing=2.4, rails=2, postT=0.25)   # el corral
    for x in (15, 31): e.obj('fence', x, 8, yaw=90, color='#e8e2d2', length=16, height=2.2, spacing=2.4, rails=2, postT=0.25)
    e.obj('horse', 23, 8, yaw=-60, color='#8a5a34', color2='#2a1a10', color3='#161616', size=1.0, mane=True)
    e.obj('dog', -14, -9, yaw=40, color='#f2f0e8', color2='#3a3a3a', color3='#1d1d1f', size=1.3, pose='sit', snout=1, ears='drop', tail=True)
    e.obj('cat', -19, 8, yaw=10, color='#d98a3a', color2='#8a5a2a', color3='#3aa65a', size=1.0, pose='sit', tail=1)
    for x, y in ((-16, 12), (-11, 22), (-19, 14), (-8, 11)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#f2f0e8', color2='#d9402f', color3='#e0a53a', size=1.0, beak=0.7, tail=1)
    e.disperso('tree', 6, 20, 36, escala=(0.9, 1.3), colores=['#4f8a3f', '#5c9a48'], color2='#5a4632', height=13, crown=5, trunk=0.85, puffs=4)
    e.disperso('flower', 14, 11, 30, escala=(0.9, 1.3), colores=['#f2c230', '#f4f0e6', '#e85a8a'], color2='#4f7a3a', height=1.4, head=0.45, petals=6)
    e.disperso('bush', 8, 12, 32, escala=(0.8, 1.2), color='#5a8a3a', width=2.6, height=1.4, masses=4)
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('El establo', (6, -4, 5), (-22, 25, 4), 58)])
    return e
