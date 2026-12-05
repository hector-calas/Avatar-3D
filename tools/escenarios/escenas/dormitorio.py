from lib import Escena, mirar

def crear():
    e = Escena('dormitorio', 'Interiores', 'Dormitorio')
    D = 20
    e.sala('Sala blanca', distance=D, height=30, colorA='#dfe3ea', colorB='#8a8f9a')
    e.piso('Madera clara', tam=D, forma='square', borde='cut')
    e.obj('bed', -11, 15.8, color='#e8e4dc', color2='#6b4f33', width=4.2, length=7, height=1.2, head=True, headH=2.6)
    e.obj('table', -6.6, 18.3, color='#9a7a4a', color2='#3b2f25', length=2, width=1.8, height=1.5, legs='four')
    e.obj('lamp', -6.6, 18.3, lift=1.5, color='#f6e7b0', color2='#2a2a2e', height=2.4, shadeW=1.1, shadeH=0.8)
    e.obj('table', 15.5, 8, yaw=-90, color='#d8d0c0', color2='#4a4a50', length=5, width=2.4, height=1.8, legs='four')     # escritorio
    e.obj('computer', 15.8, 8, lift=1.8, yaw=-90, kind='laptop', width=2.4)
    e.obj('chair', 12.4, 8, yaw=90, color='#2f3a4a', color2='#1e1e22', height=1.4, width=1.7, backH=2.2, legs='four')
    e.obj('shelf', 18.7, -4, yaw=-90, color='#8a6a3f', height=7, width=5, depth=1.2, boards=5)
    e.obj('shelf', -18.7, -2, yaw=90, color='#8a6a3f', height=6, width=4, depth=1.2, boards=4)
    e.obj('shelf', 3, 18.7, color='#6a4a2f', height=10, width=6, depth=1.4, boards=4)                                    # armario
    e.obj('lamp', 9, 17, color='#f6e7b0', color2='#2a2a2e', height=7, shadeW=1.5, shadeH=1.0)
    e.obj('bush', -17.5, -8, color='#4f7a3a', width=2.4, height=2.0, masses=5)
    e.camaras_base(general=((0, -31, 11), (0, 6, 5), 56), extra=[('La cama', (4, -2, 4), (-11, 16, 2.5), 56)])
    return e
