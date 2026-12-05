from lib import Escena, mirar

def crear():
    e = Escena('laboratorio', 'Interiores', 'Laboratorio')
    D = 24
    e.sala('Sala blanca', distance=D, height=30, colorA='#eef1f4', colorB='#a4acb4')
    e.piso('Baldosa blanca', tam=D, forma='square', borde='cut')
    for x in (-14, 14):
        e.obj('table', x, 19, color='#e8ecef', color2='#6a727c', length=10, width=2.8, height=2.6, legs='block')
        for dx in (-3, 0, 3): e.obj('computer', x + dx, 19, lift=2.6, kind='desktop', width=2.2)
    for y in (-8, 2, 12):
        e.obj('table', -21.2, y, yaw=90, color='#e8ecef', color2='#6a727c', length=6, width=2.6, height=2.6, legs='block')
        e.obj('computer', -21.2, y, lift=2.6, yaw=90, kind='laptop', width=2.0)
        e.obj('radio', -21.2, y + 2, lift=2.6, yaw=90, color='#9aa0aa', color2='#2a2a2e', color3='#e8d9a0', width=1.4, antenna=True)
    for y in (-6, 6): e.obj('shelf', 22.8, y, yaw=-90, color='#dfe3e8', height=9, width=6, depth=1.3, boards=5)
    e.obj('tv', 0, 23.5, lift=7, mount='wall', width=8)
    for x, y, c in ((-8, 21.5, '#2c7be5'), (8, 21.5, '#e5502c'), (0, 21.5, '#2ca56a')):           # equipos
        e.obj('block', x, y, color=c, shape='box', sx=2.2, sy=2.8, sz=1.8)
    for x in (-22, 22): e.obj('lamp', x, 21, color='#ffffff', color2='#6a727c', height=9, shadeW=1.8, shadeH=1.2)
    e.camaras_base(general=((0, -36, 13), (0, 6, 5), 56), extra=[('Mesa de trabajo', (-6, 4, 5), (-14, 19, 3.2), 58)])
    return e
