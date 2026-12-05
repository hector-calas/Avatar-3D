from lib import Escena

def crear():
    e = Escena('foro_romano', 'Ciudades_e_Historia', 'Foro romano')
    e.piso('Baldosa blanca', tam=36, color='#e2d6bc', grout='#b4a688', tile=4)
    e.cielo('Colinas', ground='#a89a78', silColor='#7a9a6a')
    M, M2, T = '#efe6d3', '#dccfb6', '#c9a98a'
    for sx in (-1, 1):                                                                       # dos columnatas laterales con su entablamento
        for y in (-14, -6, 2, 10, 18): e.obj('column', sx * 17, y, color=M, color2=M2, height=12, radius=0.9, shaft='round', ends=True)
        e.obj('block', sx * 17, -4, 12, color='#e6dcc6', shape='box', sx=2.6, sy=1.2, sz=20)
        e.obj('block', sx * 17, 15, 12, color='#e6dcc6', shape='box', sx=2.6, sy=1.2, sz=12)
    for x in (-10, 10): e.obj('platform', x, 27, color='#d6caae', length=20, width=8, height=1.2)   # la basílica del fondo, sobre su escalinata
    e.obj('stairs', 0, 21.6, color='#d6caae', steps=3, rise=0.4, run=1.2, width=8)
    for i in range(8): e.obj('column', -17.5 + 5 * i, 23.5, 1.2, color=M, color2=M2, height=13, radius=1.1, shaft='round', ends=True)
    for x in (-10, 10): e.obj('block', x, 26, 14.2, color='#e6dcc6', shape='box', sx=20, sy=1.4, sz=8)
    for sg in (-1, 1): e.obj('block', sg * 9.5, 26, 15.6, sg * 90, color=T, shape='wedge', sx=8, sy=4.6, sz=19)
    for x, y in ((-12, 13), (12, 13), (-12, -12), (12, -12)):                                  # estatuas sobre pedestales
        e.obj('platform', x, y, color='#e8dfc9', length=2.4, width=2.4, height=2.2)
        e.obj('block', x, y, 2.2, color='#efe6d3', shape='cylinder', sx=1.4, sy=3.2, sz=1.4)
        e.obj('block', x, y, 5.4, color='#efe6d3', shape='sphere', sx=1.2, sy=1.4, sz=1.2)
    for x, y, h in ((-13, 3, 4.5), (23, -8, 3.2), (-24, 8, 5.5)): e.obj('column', x, y, color=M, color2=M2, height=h, radius=0.95, shaft='round', ends=False)
    e.obj('log', 22, 5, yaw=30, color='#e6dcc6', color2='#d4c7ad', length=6, radius=0.95, pose='lying')
    e.obj('log', -22, -10, yaw=-20, color='#e6dcc6', color2='#d4c7ad', length=5, radius=0.95, pose='lying')
    for x, y in ((-26, 22), (26, 22), (-30, -6), (30, -4)): e.obj('pine', x, y, color='#2f5a36', color2='#5a4632', height=17, width=1.3, layers=6)
    e.disperso('bush', 8, 12, 32, color='#5a7a3a', width=2.6, height=1.4, masses=4)
    e.camaras_base(general=((0, -52, 17), (0, 8, 6), 52), extra=[('La basílica', (0, -4, 4.4), (0, 24, 7), 60)])
    return e
