from lib import Escena

def crear():
    e = Escena('concierto', 'Deporte_y_Espectaculo', 'Escenario de concierto')
    e.piso('Losas oscuras', tam=36, color='#1c1d24', grout='#0e0e12')
    e.degradado('#2a2aa8', '#05050f', 0.95)
    e.obj('platform', 0, 0, color='#25262e', length=20, width=18, height=1.2, centro_ok=True)        # el escenario
    for x, c in zip((-9, -3, 3, 9), ('#e5309a', '#30c9e5', '#e5c030', '#8a30e5')):                   # pantallas de leds al fondo
        e.obj('block', x, 14, 1.2, color=c, shape='box', sx=5.6, sy=9, sz=0.4)
    for sg in (-1, 1):
        for k, h in enumerate((5, 4)): e.obj('block', sg * 11.8, 3, 1.2 + k * 5, color='#16161a', shape='box', sx=2.4, sy=5, sz=2.4)     # torres de altavoces
        e.obj('column', sg * 11, 14, color='#1c1c20', color2='#1c1c20', height=15, radius=0.45, shaft='square', ends=False)
        e.obj('block', sg * 4.5, 14, 15, color='#1c1c20', shape='box', sx=19, sy=0.6, sz=0.6)         # el truss
    for x, c in zip((-8, -2.7, 2.7, 8), ('#ff4aa8', '#4ad8ff', '#ffe04a', '#b04aff')): e.obj('lamp', x, 12, 15, color=c, color2='#1c1c20', height=1.2, shadeW=1.6, shadeH=1.0)
    e.obj('fence', 0, -13, color='#c8c8cc', length=24, height=1.6, spacing=1.6, rails=2, postT=0.15)  # la valla del foso
    e.obj('block', -6, 11, 1.2, color='#16161a', shape='box', sx=2.2, sy=1.2, sz=1.6)
    e.obj('block', 6, 11, 1.2, color='#16161a', shape='box', sx=2.2, sy=1.2, sz=1.6)
    e.camaras_base(general=((0, -44, 16), (0, 6, 5), 54), esquina=((30, -26, 12), (0, 4, 4), 50), extra=[('El escenario', (0, -14, 3), (0, 10, 5), 58)])
    return e
