"""Genera la escena del spot de presentación (50 s, 120 BPM) con su guion.

Uso:  python tools/spot/generar_spot.py [salida.json]
Lee la secuencia de carrera de «Postura y posicion/Camina_rapido.json» y escribe una escena con un
avatar en el centro que corre y un guion (src/script.js) que lo transforma, lo viste, cambia el mundo
a su alrededor, rodea de avatares y mueve la cámara. Doc: docs/derecha/produccion/guion.md.
Los números de las acciones se pueden retocar: un pulso (b) son 0,5 s a 120 BPM.
"""
import json, random, sys, pathlib

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SALIDA = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'Escena' / 'spot.json'
random.seed(7)                                   # el guion es siempre el mismo; el azar está en la aplicación

cues = []
def cue(b, do, **kw): cues.append({'b': b, 'do': do, **kw})
# arc=grados: la cámara oscila delante del avatar en vez de dar la vuelta completa
def orbit(b, radius, height, speed, fov, z=3.2, **kw): cue(b, 'camera.orbit', center=[0, 0, z], radius=radius, height=height, speed=speed, fov=fov, **kw)
def punch(b, fov=-7, ms=260): cue(b, 'camera.punch', fov=fov, ms=ms)

# ── Acto 0 · gancho (b0–8): el avatar base corre y la cámara empieza a girar ───────────────────
# (height = altura de la cámara sobre el suelo; z = altura del punto al que mira; el avatar mide 6,4)
cue(0, 'avatar.play')
orbit(0, 13, 4.2, 22, 38)
punch(0, -9, 400); punch(4, -7)
orbit(4, 12.5, 3.8, 32, 38, z=3.6)

# ── Acto 1 · se crea por parámetros (b8–28): un aspecto nuevo en cada pulso ───────────────────
for b in range(8, 28):
    cue(b, 'avatar.random', mode=3 if b % 3 else 2, body=(b % 2 == 0))
    if b % 2 == 0: punch(b, -6, 220)
orbit(8, 9.5, 5.7, 55, 32, z=5.7, arc=50)       # a la cara, oscilando delante: se ve cada cara nueva
orbit(14, 13, 3.6, 60, 40, z=3.6, arc=70)              # a cuerpo entero
orbit(20, 9.5, 5.8, 60, 33, z=5.6, arc=55)      # a la cara otra vez
orbit(25, 12.5, 3.8, -34, 40, z=3.6)                   # y vuelve a girar

# ── Acto 2 · vístelo (b28–48): conjuntos y colores que cambian, con el fondo al ritmo ──────────
cue(28, 'avatar.random', mode=1, body=True)
for i, nombre in enumerate(['Karategi', 'Deporte', 'Casual']):
    cue(28 + 2 * i, 'avatar.outfit', preset=nombre)
for b in range(34, 48):
    cue(b, 'avatar.outfit', random=True)
    if b % 2 == 0: punch(b, -5, 200)
for i, (ca, cb) in enumerate([('#e0307a', '#12041a'), ('#2d7cf0', '#040a1c'), ('#14b88a', '#03140f'), ('#f0a030', '#1c1004'), ('#8a3df0', '#0a041c')]):
    cue(28 + 4 * i, 'world.set', gradient={'colorA': ca, 'colorB': cb, 'scale': 0.85})
orbit(28, 12, 4.2, 40, 40, z=3.7)
orbit(36, 9.5, 1.6, 46, 48, z=4.2)              # contrapicado, heroico
orbit(42, 13, 8.5, -42, 42, z=3.4)              # picado

# ── Acto 3 · construye el mundo (b48–76): el escenario cambia alrededor, aparecen objetos ──────
mundos = [dict(room='Dojo', floor='Tatami'), dict(sky='Día', floor='Césped'), dict(sky='Atardecer', floor='Arena'),
          dict(sky='Noche', floor='Hormigón'), dict(room='Cabaña de madera', floor='Madera oscura'), dict(sky='Montañas (día)', floor='Césped'),
          dict(sky='Ciudad (noche)', floor='Losas oscuras'), dict(sky='Bosque (amanecer)', floor='Tierra'), dict(room='Ladrillo', floor='Madera clara'),
          dict(sky='Colinas', floor='Césped'), dict(sky='Amanecer', floor='Arena'), dict(room='Sala blanca', floor='Baldosa blanca'),
          dict(sky='Montañas (atardecer)', floor='Tierra'), dict(room='Estudio oscuro', floor='Rejilla')]
for i, m in enumerate(mundos): cue(48 + 2 * i, 'world.set', **m)
suaves = ['bench', 'rock', 'bush', 'flower', 'log', 'platform']
altos = ['pine', 'tree', 'bush', 'rock', 'flower', 'column', 'fence', 'dog', 'cat', 'horse']
mezcla = ['makiwara', 'bag', 'sofa', 'table', 'chair', 'lamp', 'tv', 'bench', 'rabbit', 'bird', 'turtle', 'shelf']
# los objetos van a más de 13 de distancia: la cámara (radio ≤ 11,5) queda dentro del anillo
for b, tipos, n, r, sc in [(50, suaves, 5, 13, 1.3), (54, suaves, 9, 14, 1.3), (58, altos, 12, 14, 1.2), (62, altos, 16, 15, 1.2), (66, mezcla, 14, 13.5, 1.3), (70, mezcla, 20, 15, 1.2), (74, altos, 22, 17, 1.1)]:
    cue(b, 'objects.ring', types=tipos, n=n, radius=r, scale=sc, seed=b)
    punch(b, -6, 240)
orbit(48, 11.5, 4.6, 48, 44, z=3.8)
orbit(56, 11, 6.0, -52, 46, z=3.8)
orbit(64, 11, 3.4, 56, 44, z=3.8)
orbit(70, 11.5, 7.5, -58, 46, z=3.6)

# ── Acto 4 · dale vida y dirígelo (b76–100): un círculo de avatares, la cámara se abre y se cierra el círculo ─
cue(76, 'objects.clear')
cue(76, 'world.set', room='Dojo', floor='Tatami')
cue(76, 'cast.ring', n=5, radius=6.5, mode=2)
punch(76, -9, 420)
orbit(76, 19, 9.5, -30, 42)
for b in (80, 83, 86):
    cue(b, 'avatar.outfit', random=True, target='all'); punch(b, -6, 220)
for i, (emo, k) in enumerate([('happy', 1.1), ('surprised', 1.0), ('angry', 0.9), ('happy', 1.2), ('thinking', 1.0), ('happy', 1.3)]):
    cue(88 + i, 'avatar.face', emotion=emo, intensity=k, target='all')
orbit(88, 14, 4.5, 34, 42, z=3.4)
orbit(92, 12.5, 20, 26, 50, z=2.0)              # plano cenital que se abre
cue(94, 'world.set', floor='Losas oscuras', gradient={'colorA': '#5a35e0', 'colorB': '#06061a', 'scale': 0.85})   # vuelve el fondo del principio
for b in (95, 96, 97, 98):
    cue(b, 'avatar.face', emotion='happy', intensity=1.3, target='all'); punch(b, -5, 220)
orbit(98, 24, 15, 22, 48)

escena = {
    'v': 1, 'type': 'scene', 'name': 'spot', 'stage': 'floor',
    'floor': {'type': 'tiles', 'params': {'color': '#3b3f4a', 'grout': '#1c1e25', 'tile': 2.4, 'groutW': 0.07, 'variance': 0.18, 'bond': True}},
    'backdrop': {'id': 'param', 'color': '#3a5a8c', 'background': {'v': 1, 'type': 'gradient', 'params': {'colorA': '#5a35e0', 'colorB': '#06061a', 'scale': 0.85}}},
    'avatars': [{'v': 2, 'name': 'Corredor', 'avatarX': 0, 'avatarY': 0, 'topWear': 'tshirt', 'bottomWear': 'shorts', 'shoes': 'sneakers',
                 'clothColor': '#3a7bd5', 'pantsColor': '#222831', 'shoeColor': '#f2f2ee',
                 'sequence': {**json.loads((RAIZ / 'Postura y posicion' / 'Camina_rapido.json').read_text(encoding='utf8')), 'loop': True}}],
    'script': {'v': 1, 'type': 'script', 'bpm': 120, 'end': 50000, 'cues': cues},
}
SALIDA.parent.mkdir(parents=True, exist_ok=True)
SALIDA.write_text(json.dumps(escena, indent=1, ensure_ascii=False), encoding='utf8')
print(f'{SALIDA.name}: {len(cues)} eventos, {len(escena["script"]["cues"]) and 50} s, {SALIDA.stat().st_size // 1024} KB')
