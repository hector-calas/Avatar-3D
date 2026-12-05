from lib import Escena

def crear():
    e = Escena('templo_japones', 'Ciudades_e_Historia', 'Templo japonés')
    e.piso('Arena', tam=38, color='#d8cfb8', color2='#c4b99c')
    e.cielo('Montañas (día)', ground='#cfc6ac', silColor='#7a8aa0', silFog=0.75)
    R = '#b8352a'
    for sg in (-1, 1): e.obj('column', sg * 5.5, 19, color=R, color2=R, height=12, radius=0.8, shaft='round', ends=False)    # el torii
    e.obj('block', 0, 19, 12, color='#1f1f22', shape='box', sx=16, sy=1.0, sz=1.6)
    e.obj('block', 0, 19, 9.4, color=R, shape='box', sx=12, sy=0.8, sz=1.0)
    TX, TY = 0, 32                                                                            # el templo
    e.obj('platform', TX, TY, color='#8a7a66', length=20, width=10, height=1.5)
    e.obj('stairs', TX, 25.6, color='#8a7a66', steps=4, rise=0.375, run=1.1, width=6)
    for i in range(6): e.obj('column', -8 + 3.2 * i, 28, 1.5, color=R, color2=R, height=7, radius=0.45, shaft='square', ends=False)
    e.obj('block', TX, TY, 8.5, color='#e8dcc0', shape='box', sx=18, sy=0.8, sz=9)
    for sg in (-1, 1): e.obj('block', sg * 5.6, TY, 9.3, sg * 90, color='#3a3030', shape='wedge', sx=11, sy=4.6, sz=11.4)
    e.obj('block', TX, TY, 13.9, color='#3a3030', shape='box', sx=2.4, sy=0.8, sz=2)
    for sg in (-1, 1):
        for y in (-4, 8, 16, 26): e.obj('lamp', sg * 10, y, color='#d8d2c0', color2='#8a8a84', height=3.6, shadeW=1.3, shadeH=1.0)   # faroles de piedra
    for x, y in ((-18, 20), (18, 22), (-22, 4), (22, 0), (-20, 34), (20, 36), (-26, 28), (26, 30)):                        # cerezos
        e.obj('tree', x, y, yaw=x * 5, color='#f0b6c8', color2='#4a3a30', height=9, crown=4, trunk=0.55, puffs=5)
    e.disperso('rock', 8, 14, 34, escala=(0.8, 1.6), color='#7a7a74', size=2.4, squash=0.65, irreg=0.7, seed=6)
    e.disperso('bush', 8, 12, 32, escala=(0.7, 1.1), color='#3f7a3a', width=2.4, height=1.3, masses=4)
    e.camaras_base(general=((0, -50, 17), (0, 14, 6), 54), extra=[('El torii', (0, -2, 4), (0, 22, 7), 58)])
    return e
