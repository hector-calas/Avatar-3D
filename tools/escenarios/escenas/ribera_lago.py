from lib import Escena

def crear():
    e = Escena('ribera_lago', 'Naturaleza', 'Ribera de un lago')
    e.piso('Tierra', tam=40, color='#8a7a58', color2='#6e6244')
    e.cielo('Atardecer', ground='#6a7a4a', clouds=0.4)
    e.obj('water', 0, 30, color='#3a86a8', color2='#f0f4f2', width=60, depth=28, waves=0.07, freq=0.9, speed=0.8, flow=-90, foam=True, opacity=0.88)   # el lago
    e.obj('block', 11, 14, 0.9, color='#8a6a3f', shape='box', sx=3.4, sy=0.3, sz=16)      # embarcadero
    for dy in (7, 11, 15, 19, 21): e.obj('block', 11 - 1.5, 14 - 8 + (dy - 7) * 0.9, color='#5a4028', shape='box', sx=0.35, sy=0.9, sz=0.35)
    e.obj('boat', 14.6, 22, 0.2, yaw=170, color='#a8441f', color2='#f2ead0', color3='#5a3a20', kind='row', length=13)   # barca amarrada
    e.obj('boat', -10, 34, 0.2, yaw=-30, color='#2c6fb7', color2='#f2ead0', color3='#5a3a20', kind='sail', length=22)
    for x in (-14, -9, -3, 3): e.obj('bush', x, 16 + (x % 3), color='#4a7a3a', width=2.2, height=2.2, masses=4)   # juncos y matorral de la orilla
    e.disperso('pine', 7, 26, 42, sector=(165, 215), escala=(0.9, 1.35), colores=['#2a5a3a', '#35683f'], color2='#4a3a2a', height=16, width=3.2, layers=5)
    e.disperso('pine', 7, 26, 42, sector=(-35, 15), escala=(0.9, 1.35), colores=['#2a5a3a', '#35683f'], color2='#4a3a2a', height=16, width=3.2, layers=5)
    e.disperso('rock', 8, 12, 34, escala=(0.7, 1.4), color='#7a766a', size=2.4, squash=0.6, irreg=0.6, seed=8, evitar=(10, 170, 52))
    e.obj('log', -13, 4, yaw=20, color='#6e5035', color2='#c9a56a', length=5, radius=0.6, pose='lying')
    e.obj('campfire', -15, -5, color='#6a6a64', color2='#5a3a22', color3='#ff9a2e', size=1.0)
    e.obj('log', -12, -9, yaw=100, color='#6e5035', color2='#c9a56a', length=3.5, radius=0.5, pose='lying')
    e.camaras_base(general=((0, -60, 24), (0, 8, 3), 46), esquina=((42, -40, 22), (0, 10, 3), 48), extra=[('El embarcadero', (-8, -4, 4), (11, 18, 1.5), 58)])
    return e
