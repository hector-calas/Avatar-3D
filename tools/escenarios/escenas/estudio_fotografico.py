from lib import Escena

def crear():
    e = Escena('estudio_fotografico', 'Estilizados', 'Estudio fotográfico')
    e.piso('Liso azulado', tam=34, color='#f2f2f4')
    e.degradado('#ffffff', '#b8bec8', 1.1)
    e.luz('Estudio', ambient=0.95, keyInt=1.6)
    for x, y, yw in ((-15, -2, 60), (15, -4, -60), (-8, 17, 20)):                                  # cajas de luz
        e.obj('lamp', x, y, yaw=yw, color='#ffffff', color2='#2a2a2e', height=9, shadeW=3, shadeH=2)
    for x, yw in ((-12, 40), (12, -40)): e.obj('block', x, 10, yaw=yw, color='#f4f4f6', shape='box', sx=5, sy=6.5, sz=0.25)   # reflectores
    e.obj('chair', -12, 16, yaw=mirar_(-12, 16), color='#2a2a2e', color2='#2a2a2e', height=1.8, width=1.4, backH=0.8, legs='pedestal')
    e.obj('table', 13, 15, color='#e8e8ea', color2='#3a3a40', length=3, width=2, height=1.6, legs='pedestal')
    e.camaras_base(general=((0, -44, 16), (0, 6, 4), 54), extra=[('Las luces', (0, -10, 4), (-15, -2, 5), 58)])
    return e

def mirar_(x, y):
    from lib import mirar
    return mirar(x, y)
