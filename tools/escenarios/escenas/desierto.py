from lib import Escena

def crear():
    e = Escena('desierto', 'Naturaleza', 'Desierto')
    e.piso('Arena', tam=40, color='#d9b87a', color2='#c4a066')
    e.cielo('Atardecer', ground='#c9a46a')
    for x, y, w, h, yw in ((-30, 40, 18, 18, 10), (-4, 47, 20, 20, -8), (24, 42, 16, 16, 20), (44, 22, 14, 15, 5), (-44, 18, 14, 14, -15)):    # mesetas lejanas
        e.meseta(x, y, w, h, yaw=yw)
    for cx, cy, h in ((-15, 12, 6.5), (14, 17, 5.5), (20, -8, 7), (-20, -12, 5)):                          # cactus de candelabro
        e.obj('column', cx, cy, color='#4f8a4f', color2='#4f8a4f', height=h, radius=0.45, shaft='round', ends=False)
        for s in (-1, 1):
            e.obj('block', cx + s * 0.6, cy, h * 0.35, color='#4f8a4f', shape='box', sx=0.9, sy=0.55, sz=0.55)
            e.obj('column', cx + s * 1.1, cy, h * 0.35, color='#4f8a4f', color2='#4f8a4f', height=h * 0.42, radius=0.3, shaft='round', ends=False)
    e.disperso('rock', 14, 11, 36, escala=(0.8, 1.8), colores=['#b58a5a', '#a67a4a', '#c19a6a'], size=2.6, squash=0.65, irreg=0.7, seed=13)
    e.disperso('log', 3, 12, 28, color='#8a6a4a', color2='#b09070', length=4, radius=0.4, pose='lying')
    e.disperso('bush', 6, 13, 32, escala=(0.6, 1.0), color='#8a8a4a', width=2.2, height=1.0, masses=3)
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('Las mesetas', (-4, -6, 3.4), (-10, 32, 6), 58)])
    return e
