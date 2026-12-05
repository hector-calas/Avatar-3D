from lib import Escena

def crear():
    e = Escena('selva', 'Naturaleza', 'Selva')
    e.piso('Césped', tam=40, color='#2f5a2a', color2='#1f3a1c')
    e.cielo('Día', ground='#2a4a2a', haze=0.7, zenith='#2a7aa0', horizon='#cfe8d8')
    e.disperso('tree', 32, 13, 37, escala=(0.9, 1.4), colores=['#2f6a2f', '#3a7a34', '#27582a', '#2a6a3a'], color2='#4a3a2a', height=18, crown=6.2, trunk=1.0, puffs=5)
    e.disperso('bush', 16, 11, 34, escala=(0.9, 1.5), colores=['#2a6a2a', '#357a30', '#3f8a3a'], width=3, height=1.8, masses=5)
    e.disperso('flower', 16, 11, 30, escala=(1.0, 1.6), colores=['#f08a1a', '#d9308a', '#e03030', '#f2c230'], color2='#2f6a2a', height=1.7, head=0.6, petals=8)
    e.disperso('log', 3, 12, 28, color='#4a5a3a', color2='#8a8a5a', length=5, radius=0.6, pose='lying')
    e.disperso('rock', 6, 12, 32, escala=(0.8, 1.5), color='#6a7a5a', size=2.4, squash=0.6, irreg=0.7, seed=4)
    for x, y in ((12, -4), (-13, 9), (15, 12), (-11, -12)): e.obj('bird', x, y, yaw=e.rng.uniform(-180, 180), color='#2a6ad9' if x > 0 else '#d93a2a', color2='#26406f', color3='#e0a53a', size=1.1, beak=1.3, tail=1.6)
    e.obj('turtle', -14, -6, yaw=40, color='#4f6a2a', color2='#8a8a4a', color3='#161616', size=1.0, shell=0.8)
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('Bajo las copas', (-8, -8, 3), (6, 16, 6), 62)])
    return e
