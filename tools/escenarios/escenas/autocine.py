from lib import Escena

def crear():
    e = Escena('autocine', 'Vehiculos', 'Autocine')
    e.piso('Tierra', tam=40, color='#3a3228', color2='#2a241c')
    e.cielo('Noche', ground='#0e121e')
    e.luz('Noche', ambient=0.75, keyInt=0.9, fillInt=0.4, skyColor='#5a6aa8')
    e.obj('block', 0, 56, 6, color='#f2f4ff', shape='box', sx=20, sy=12, sz=0.6, scale=2, glow=1.15)           # la pantalla
    e.obj('block', 0, 56.4, 5.6, color='#1c1c20', shape='box', sx=20.6, sy=12.8, sz=0.5, scale=2)
    for x in (-14, 14): e.obj('block', x, 57.2, color='#2a2a30', shape='box', sx=1.4, sy=20, sz=1.4, scale=1)
    e.obj('block', 0, 36, color='#8a8f98', shape='box', sx=6, sy=4, sz=5)                                      # la cabina del proyector
    e.obj('block', 0, 33.4, 3, color='#ffe9a8', shape='box', sx=2, sy=1, sz=0.2, glow=1.1)
    cols = ['#c8352b', '#2c7be5', '#e8b02a', '#3a8a4a', '#f2f0e8', '#8a4bd6', '#e85a8a', '#2a2a30']
    k = 0
    for y, xs in ((20, (-27, -14, 14, 27)), (34, (-32, -22, -12, 12, 22, 32)), (46, (-30, -18, -6, 6, 18, 30))):
        for x in xs:
            kind = ('sedan', 'hatch', 'sport', 'pickup')[k % 4]
            e.obj('car', x, y, yaw=180 + e.rng.uniform(-6, 6), color=cols[k % 8], kind=kind, length=13, lights=(k % 5 == 0)); k += 1
    e.obj('van', -40, 18, yaw=170, color='#f2efe6'); e.obj('truck', 40, 30, yaw=160, color='#2f6a4a', color2='#d8d4c8', length=28)
    e.obj('block', 16, -8, color='#c8352b', shape='box', sx=7, sy=5, sz=5); e.obj('block', 16, -8, 5, color='#f2efe6', shape='box', sx=7.6, sy=0.6, sz=5.6)   # el bar
    e.obj('block', 16, -11, 2.6, color='#ffe9a8', shape='box', sx=4, sy=1.6, sz=0.2, glow=1.1)
    for x, y in ((-18, -10), (-24, -4), (22, -12)): e.obj('lamp', x, y, color='#ffe2a0', color2='#2a2a2e', height=6, shadeW=1.4, shadeH=1.0)
    for x in (-14, 14): e.obj('torch', x, 12, height=6)
    e.camaras_base(general=((0, -44, 18), (0, 36, 10), 62), esquina=((-44, -34, 20), (0, 34, 8), 58), extra=[('La pantalla', (0, 6, 5), (0, 56, 14), 60), ('Desde la fila', (-8, 12, 3.5), (0, 56, 12), 58)])
    return e
