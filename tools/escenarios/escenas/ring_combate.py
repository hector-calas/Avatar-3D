from lib import Escena

def crear():
    e = Escena('ring_combate', 'Deporte_y_Espectaculo', 'Ring de combate')
    e.piso('Losas oscuras', tam=34, color='#2a2c34', grout='#15161b')
    e.degradado('#3a1a4a', '#06060f', 0.9)
    e.obj('platform', 0, 0, color='#2a4a9a', length=20, width=20, height=0.9, centro_ok=True)      # el ring: los avatares van encima
    for sx, sy, c in ((-1, -1, '#b8352a'), (1, -1, '#2f4aa8'), (-1, 1, '#f2f0e8'), (1, 1, '#f2f0e8')):
        e.obj('column', sx * 9.6, sy * 9.6, 0.9, color=c, color2=c, height=5.5, radius=0.4, shaft='square', ends=False)
    e.obj('fence', 0, 9.6, 0.9, color='#d8d8da', length=19, height=3.2, spacing=5, rails=3, postT=0.12)    # sin cuerdas delante: no tapan a los avatares
    for sx in (-9.6, 9.6): e.obj('fence', sx, 0, 0.9, 90, color='#d8d8da', length=19, height=3.2, spacing=5, rails=3, postT=0.12)
    for x in (-8, 0, 8):                                                                          # gradas en tres lados
        for y in (15.5, 18.5): e.obj('bench', x, y, yaw=180, color='#3a3f4a', color2='#1e1e22', length=7, back=False)
    for y in (-8, 0, 8):
        for x in (-15.5, -18.5): e.obj('bench', x, y, yaw=90, color='#3a3f4a', color2='#1e1e22', length=7, back=False)
        for x in (15.5, 18.5): e.obj('bench', x, y, yaw=-90, color='#3a3f4a', color2='#1e1e22', length=7, back=False)
    for x, y in ((-14, 14), (14, 14), (-14, -14), (14, -14)): e.obj('lamp', x, y, color='#fff2c0', color2='#2a2a2e', height=9, shadeW=3, shadeH=1.8)
    e.camaras_base(general=((0, -44, 16), (0, 6, 4), 54), esquina=((30, -28, 13), (0, 2, 3), 50), extra=[('Desde la grada', (-4, 14, 5), (0, -2, 2.5), 56)])
    return e
