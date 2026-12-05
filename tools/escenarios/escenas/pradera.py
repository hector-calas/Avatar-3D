from lib import Escena

def crear():
    e = Escena('pradera', 'Naturaleza', 'Pradera')
    e.piso('Césped', tam=40)
    e.cielo('Colinas', ground='#7a9a5a', clouds=0.55)
    flores = ['#d9402f', '#f2c230', '#8a4bd6', '#f4f0e6', '#e85a8a', '#2c7be5']
    e.disperso('flower', 46, 11, 34, escala=(0.9, 1.5), colores=flores, color2='#4f7a3a', height=1.5, head=0.5, petals=7)
    e.disperso('bush', 10, 12, 34, escala=(0.8, 1.3), color='#5a8a3a', width=2.8, height=1.5, masses=4)
    e.disperso('tree', 6, 24, 38, escala=(0.9, 1.3), colores=['#4f8a3f', '#5c9a48'], color2='#5a4632', height=13, crown=5, trunk=0.85, puffs=4)
    e.disperso('rock', 6, 14, 34, escala=(0.7, 1.4), color='#a8a498', size=2.4, squash=0.6, irreg=0.5, seed=3)
    for x, y in ((14, 6), (-16, 3), (11, -14)): e.obj('rabbit', x, y, yaw=e.rng.uniform(-180, 180), color='#cfc3b2', color2='#f5f1ea', color3='#2a1f1f', size=1.0, ears=0.8)
    e.obj('horse', 22, 15, yaw=-120, color='#8a5a34', color2='#2a1a10', color3='#161616', size=1.0, mane=True)
    e.obj('dog', -15, -12, yaw=30, color='#b9854f', color2='#7a5530', color3='#1d1d1f', size=1.4, pose='sit', snout=1, ears='drop', tail=True)
    for x, y in ((-12, 8), (16, -5), (6, 18)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#4a7fc4', color2='#26406f', color3='#e0a53a', size=1.0, beak=1, tail=1)
    for x in (-15, 15): e.obj('fence', x, 36, color='#8a6a3f', length=28, height=2, spacing=2.5, rails=2, postT=0.25)
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('A ras de hierba', (-4, -12, 1.4), (6, 14, 2.4), 60)])
    return e
