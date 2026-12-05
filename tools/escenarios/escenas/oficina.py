from lib import Escena, mirar

def crear():
    e = Escena('oficina', 'Interiores', 'Oficina')
    D = 24
    e.sala('Sala blanca', distance=D, height=30, colorA='#dfe3e8', colorB='#9aa0aa')
    e.piso('Baldosa blanca', tam=D, forma='square', borde='cut')
    for x in (-15, -5, 5, 15):                                                              # fila de mesas al fondo
        e.obj('table', x, 17.5, color='#c9b89a', color2='#3a3d45', length=4.2, width=2.2, height=1.8, legs='four')
        e.obj('computer', x, 17.9, lift=1.8, kind='desktop', width=2.0)
        e.obj('chair', x, 14.8, yaw=180, color='#2f3a4a', color2='#1e1e22', height=1.4, width=1.6, backH=2.2, legs='four')
    for y in (-4, 6):                                                                       # y dos puestos a cada lado
        e.obj('table', -21, y, yaw=90, color='#c9b89a', color2='#3a3d45', length=4.2, width=2.2, height=1.8, legs='four')
        e.obj('computer', -21, y, lift=1.8, yaw=90, kind='desktop', width=2.0)
        e.obj('chair', -18.2, y, yaw=-90, color='#2f3a4a', color2='#1e1e22', height=1.4, width=1.6, backH=2.2, legs='four')
        e.obj('table', 21, y, yaw=-90, color='#c9b89a', color2='#3a3d45', length=4.2, width=2.2, height=1.8, legs='four')
        e.obj('computer', 21, y, lift=1.8, yaw=-90, kind='desktop', width=2.0)
        e.obj('chair', 18.2, y, yaw=90, color='#2f3a4a', color2='#1e1e22', height=1.4, width=1.6, backH=2.2, legs='four')
    e.obj('tv', 0, 23.5, lift=7.5, mount='wall', width=8)
    for x in (-10, 10): e.obj('shelf', x, 23.1, color='#d8d8dc', height=9, width=5, depth=1.2, boards=5)
    for x, y in ((-22, 19), (22, 19), (-22, -14), (22, -14)): e.obj('bush', x, y, color='#4f7a3a', width=2.4, height=2.2, masses=5)
    e.obj('lamp', 11, 12, color='#f6e7b0', color2='#2a2a2e', height=8, shadeW=1.5, shadeH=1.0)
    e.camaras_base(general=((0, -36, 13), (0, 6, 5), 56), extra=[('Puestos', (0, 3, 5), (0, 17, 3), 60)])
    return e
