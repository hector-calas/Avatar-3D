from lib import Escena

def crear():
    e = Escena('montana_valle', 'Naturaleza', 'Montaña y valle')
    e.piso('Tierra', tam=40)
    e.cielo('Montañas (día)', ground='#6a6a58')
    for x, y, w, h, yw in ((-30, 40, 20, 20, 8), (0, 47, 20, 20, -6), (30, 40, 20, 18, 12), (46, 18, 16, 16, 0), (-46, 16, 16, 17, -10)):      # riscos
        e.meseta(x, y, w, h, colores=('#6f6f6a', '#7a7a74', '#8a8a82'), yaw=yw)
    e.disperso('rock', 18, 13, 36, escala=(1.2, 2.2), colores=['#8a8a82', '#7a7a74', '#9a988e'], size=4.2, squash=0.65, irreg=0.7, seed=11)
    e.disperso('pine', 22, 14, 36, escala=(0.9, 1.3), colores=['#2f5a36', '#27503a'], color2='#5a4632', height=16, width=3.2, layers=5)
    e.disperso('bush', 8, 12, 30, escala=(0.8, 1.2), color='#5a7a3a', width=2.6, height=1.4, masses=4)
    # cabaña de troncos con tejado a dos aguas y chimenea
    CX, CY = -21, 19
    e.obj('block', CX, CY, color='#8a5a35', shape='box', sx=11, sy=5, sz=8)
    e.obj('block', CX - 2.75, CY, 5, -90, color='#5a3a2a', shape='wedge', sx=9, sy=3.4, sz=5.7)
    e.obj('block', CX + 2.75, CY, 5, 90, color='#5a3a2a', shape='wedge', sx=9, sy=3.4, sz=5.7)
    e.obj('block', CX + 3, CY + 1, 6, 0, color='#6d5a50', shape='box', sx=1.4, sy=5, sz=1.4)
    e.obj('log', CX + 8, CY - 4, yaw=20, color='#6e5035', color2='#c9a56a', length=5, radius=0.6, pose='lying')
    e.obj('log', CX + 8, CY - 6, yaw=-10, color='#6e5035', color2='#c9a56a', length=5, radius=0.6, pose='lying')
    e.camaras_base(general=((0, -60, 26), (0, 4, 3), 46), esquina=((40, -42, 24), (0, 4, 3), 48), extra=[('La cabaña', (-6, -2, 4), (-21, 19, 3.5), 56)])
    return e
