from lib import Escena

def crear():
    e = Escena('pista_aterrizaje', 'Vehiculos', 'Pista de aterrizaje')
    e.piso('Césped', tam=40)
    e.cielo('Colinas', ground='#7a9a5a', clouds=0.5)
    for x in (-40, -20, 0, 20, 40): e.obj('block', x, 22, color='#4a4c52', shape='box', sx=20, sy=0.2, sz=14)       # la pista
    for x in range(-42, 44, 12): e.obj('block', x, 22, 0.2, color='#f2f0e6', shape='box', sx=5, sy=0.2, sz=0.5)
    for x in (-24, 24): e.obj('block', x, 18, color='#e8b02a', shape='box', sx=2, sy=0.2, sz=0.8, yaw=0)
    e.obj('plane', -14, 22.5, 0.4, yaw=90, color='#e9e6df', color2='#c43b2f', length=26)
    e.obj('plane', 28, 34, yaw=-35, color='#f2f0e8', color2='#2c6fb7', length=22)
    e.obj('plane', -34, 6, yaw=25, color='#e8d848', color2='#2a2a2e', length=20)
    e.obj('block', -34, 38, color='#c9c9c4', shape='box', sx=20, sy=9, sz=16)                                      # hangar
    e.obj('block', -34 - 5.2, 38, 9, -90, color='#6b6b70', shape='wedge', sx=16.4, sy=4, sz=10.4)
    e.obj('block', -34 + 5.2, 38, 9, 90, color='#6b6b70', shape='wedge', sx=16.4, sy=4, sz=10.4)
    e.obj('block', -34, 29.9, color='#2a2c30', shape='box', sx=12, sy=7, sz=0.3)
    e.obj('block', 20, 44, color='#e8e8e8', shape='cylinder', sx=3, sy=14, sz=3)                                  # torre de control
    e.obj('block', 20, 44, 14, color='#2a3a4a', shape='box', sx=7, sy=3, sz=7, glow=0.5)
    e.obj('block', 20, 44, 17, color='#c43b2f', shape='box', sx=8, sy=0.6, sz=8)
    e.obj('truck', 36, 8, yaw=140, color='#e8e4d8', color2='#c43b2f', length=28)
    e.obj('car', 6, 36, yaw=-20, color='#e8b02a', kind='pickup')
    e.obj('column', 40, 30, color='#c43b2f', color2='#c43b2f', height=9, radius=0.15, shaft='round', ends=False)      # manga de viento
    e.obj('block', 40, 30, 8, -90, color='#e8601c', shape='wedge', sx=1.2, sy=1.4, sz=4)
    e.disperso('tree', 6, 26, 40, escala=(0.9, 1.3), colores=['#4f8a3f', '#5c9a48'], color2='#5a4632', height=13, crown=5, trunk=0.85, puffs=4, sector=(15, 165))
    e.disperso('bush', 8, 12, 32, escala=(0.8, 1.2), color='#5a8a3a', width=2.6, height=1.4, masses=4, sector=(200, 340))
    e.camaras_base(general=((0, -58, 24), (0, 20, 4), 50), esquina=((40, -40, 22), (0, 22, 4), 52), extra=[('La pista', (-30, 8, 3), (10, 22, 2), 60)])
    return e
