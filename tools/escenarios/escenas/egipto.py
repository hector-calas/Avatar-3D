import math
from lib import Escena

def piramide(e, x, y, esc, capas, color, tope):
    """Pirámide escalonada de bloques: base de 20 (por `esc`), cada capa de 1,6 de alto."""
    for i in range(capas):
        w = 20 * (1 - i / (capas + 0.6))
        e.obj('block', x, y, i * 1.6 * esc, scale=esc, color=tope if i == capas - 1 else color, shape='box', sx=w, sy=1.6, sz=w)

def crear():
    e = Escena('egipto', 'Ciudades_e_Historia', 'Egipto: templo, Nilo y pirámides')
    e.piso('Arena', tam=40, color='#d9bf84', color2='#c4a76c')
    e.cielo('Día', ground='#d8c27a', clouds=0.25)
    ARE, ORO, PIE = '#e3cd9f', '#c9a24a', '#cdb584'
    # las pirámides, al fondo
    piramide(e, -14, 56, 2.0, 9, '#dcc58f', '#e8b94a')
    piramide(e, 30, 58, 1.6, 8, '#d2b87e', '#e8b94a')
    piramide(e, 52, 48, 1.1, 6, '#cdb27a', '#e8b94a')
    # avenida de columnas enormes
    for sg in (-1, 1):
        for y in (-12, -2, 8, 18, 28):
            e.obj('column', sg * 17, y, scale=1.6, color=ARE, color2=ORO, height=14, radius=1.1, shaft='round', ends=True)
        for y in (-7, 13): e.obj('block', sg * 17, y, 22.4, color=PIE, shape='box', sx=3.6, sy=1.5, sz=18)     # dinteles
        e.obj('block', sg * 17, 25, 22.4, color=PIE, shape='box', sx=3.6, sy=1.5, sz=9)
    # pilono de la entrada del templo, con su puerta
    for sg in (-1, 1):
        e.obj('block', sg * 17, 38, color='#d6bd8a', shape='box', sx=12, sy=10, sz=6, scale=1.4)
        e.obj('block', sg * 17, 38, 14, color=ORO, shape='box', sx=12.6, sy=1.2, sz=6.6, scale=1.4)
        e.obj('torch', sg * 7.5, 30, height=8)
        e.obj('torch', sg * 12, 8, height=8)
    # coloso sentado a cada lado
    for sg, yaw in ((-1, 90), (1, -90)):
        x = sg * 29
        e.obj('block', x, 14, color=PIE, shape='box', sx=7, sy=5, sz=8, yaw=yaw)
        e.obj('block', x, 14, 5, color=ARE, shape='box', sx=5.2, sy=7, sz=3.4, yaw=yaw)
        e.obj('block', x, 14, 12, color='#c98a52', shape='sphere', sx=3.6, sy=3.8, sz=3.6)
        e.obj('block', x, 14, 13.6, color='#2a3a6a', shape='cone', sx=3.4, sy=3, sz=3.4)               # tocado
    # obeliscos
    for sg in (-1, 1):
        e.obj('block', sg * 6.5, 44, color=PIE, shape='box', sx=1.6, sy=16, sz=1.6, scale=1.5)
        e.obj('block', sg * 6.5, 44, 24, color=ORO, shape='cone', sx=1.9, sy=3, sz=1.9, scale=1.5)
    # la esfinge
    e.obj('block', 30, -12, color='#d6bd8a', shape='box', sx=4.4, sy=3.4, sz=10, yaw=-90, scale=1.4)
    e.obj('block', 30, -12, 3.4, color='#d6bd8a', shape='box', sx=3.4, sy=2.6, sz=3.4, yaw=-90, scale=1.4)
    e.obj('block', 24.2, -12, color='#d6bd8a', shape='box', sx=1, sy=1.2, sz=3.6, yaw=-90, scale=1.4)
    e.obj('block', 24.2, -9.6, color='#d6bd8a', shape='box', sx=1, sy=1.2, sz=3.6, yaw=-90, scale=1.4)
    # el Nilo, a la izquierda, con dos faluchos
    e.obj('water', -34, 8, yaw=90, color='#2f8aa0', color2='#e8f0e4', width=60, depth=18, waves=0.08, freq=1, speed=0.9, flow=90, foam=True, opacity=0.88)
    for y, yaw in ((-4, 8), (22, -10)):
        e.obj('block', -34, y, 0.1, yaw=yaw, color='#8a5a2f', shape='box', sx=2.2, sy=0.8, sz=7)
        e.obj('block', -34, y + 3.9, 0.1, yaw=yaw + 180, color='#8a5a2f', shape='wedge', sx=2.2, sy=0.8, sz=1.6)
        e.obj('block', -34, y, 0.8, yaw=yaw, color='#5a3a20', shape='cylinder', sx=0.2, sy=6.5, sz=0.2)
        e.obj('block', -34.4, y, 2.2, yaw=yaw, color='#f2ead0', shape='wedge', sx=0.12, sy=4.5, sz=4)
    for y in (-12, -4, 4, 12, 20): e.obj('tree', -23.5, y, color='#4a8a3a', color2='#6a5438', height=9, crown=2.4, trunk=0.35, puffs=3)   # palmeras de la orilla
    e.disperso('rock', 8, 12, 36, escala=(0.7, 1.5), color='#b8a27a', size=2.4, squash=0.6, irreg=0.6, seed=4, evitar=(10, 170, 42))
    e.disperso('bush', 8, 12, 32, escala=(0.8, 1.2), color='#8a8a3a', width=2.2, height=1.2, masses=3, evitar=(10, 170, 42))
    e.camaras_base(general=((0, -62, 40), (0, 20, 10), 52), esquina=((-52, -46, 30), (-4, 20, 6), 54),
                   extra=[('La avenida', (0, -16, 3), (0, 34, 14), 62), ('Las pirámides', (0, -10, 6), (0, 56, 16), 66), ('El Nilo', (6, -40, 14), (-34, 10, 1), 54)])
    return e
