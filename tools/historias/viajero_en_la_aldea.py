"""Genera «El viajero y el pozo»: una escena con guion de 30 s (120 BPM, 60 pulsos) para grabar con tools/grabar_toma.py.

Uso:  python tools/historias/viajero_en_la_aldea.py [salida.json]
      python tools/grabar_toma.py Escena/Historias/viajero_aldea.json --segundos 30 --salida Videos/viajero_aldea.mp4

Parte de la escena «Aldea medieval» (Escena/Ciudades_e_Historia), le añade un banco, dos avatares con su ropa y un guion
con las acciones de movimiento (avatar.walk, avatar.gesture, avatar.turn), la emoción y la cámara. Un pulso son 0,5 s.
Coordenadas del escenario: x a la derecha, y hacia el fondo (la cámara general está en y negativa); el centro es libre (radio 9).
"""
import json, math, sys, pathlib

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SALIDA = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'Escena' / 'Historias' / 'viajero_aldea.json'
base = json.loads((RAIZ / 'Escena' / 'Ciudades_e_Historia' / 'aldea_medieval.json').read_text(encoding='utf-8'))

POZO = (12, -3)
BANCO = (6, 3)
def rumbo(de, a): return round(math.degrees(math.atan2(a[0] - de[0], -(a[1] - de[1]))), 1)   # el mismo que usa Face.jsx

# ── Reparto ─────────────────────────────────────────────────────────────────────────────────────
INI_V, INI_A = (-14, -6), (10, 0)
viajero = {
    'v': 2, 'name': 'Viajero', 'avatarX': INI_V[0], 'avatarY': INI_V[1], 'avatarYaw': rumbo(INI_V, (-3, -1)),
    'sex': -1, 'shape': 'square', 'skin': '#d6a07a', 'hair': 'short', 'hairColor': '#4a3322',
    'beard': 'full', 'facialHairColor': '#4a3322', 'brows': 'thick', 'eyes': 'droopy', 'nose': 'aquiline',
    'shoulderW': 0.82, 'chestD': 0.46, 'bodyType': 0.55, 'pectSize': 0.2,
    'topWear': 'coat', 'bottomWear': 'pants', 'shoes': 'boots', 'beltOn': True,
    'clothColor': '#6b4a2f', 'pantsColor': '#4a4034', 'shoeColor': '#2b1e14', 'beltColor': '#3a2a1a', 'buttonColor': '#c9a34a',
}
aldeana = {
    'v': 2, 'name': 'Aldeana', 'avatarX': INI_A[0], 'avatarY': INI_A[1], 'avatarYaw': rumbo(INI_A, POZO),
    'sex': 1, 'shape': 'oval', 'skin': '#e8b494', 'hair': 'braid', 'hairColor': '#8a4a2a',
    'brows': 'arched', 'eyes': 'almond', 'mouth': 'full', 'lipColor': '#b8584f', 'ears': 'small',
    'bustSize': 0.3, 'hipW': 0.7, 'waistW': 0.4, 'shoulderW': 0.66,
    'topWear': 'tunicLong', 'bottomWear': 'none', 'shoes': 'sandals', 'beltOn': True,
    'clothColor': '#d9c9a0', 'shoeColor': '#8a6a3a', 'beltColor': '#7a3b2e',
}

# ── Guion ─────────────────────────────────────────────────────────────────────────────────────
cues = []
def cue(b, do, **kw): cues.append({'b': b, 'do': do, **kw})
# encuadres propios (pos y target en coordenadas del escenario: x derecha, y al fondo, z arriba)
ENCUADRES = [('c6', 'Llegada', (2, -26, 9), (-1, -1, 4), 48), ('c7', 'Saludo', (3, -18, 6), (3.5, 0, 4.5), 46),
             ('c8', 'El pozo', (5, -21, 5), (8, -2, 4), 44), ('c9', 'El banco', (4, -12, 4), (7, 2, 3.8), 46),
             ('c10', 'Despedida', (-2, -30, 13), (8, 0, 3), 46)]
def plano(b, id, ms=1800): cue(b, 'camera.shot', shot=id, move=ms)
V, A = 0, 1

# Acto 1 (0–4 s): el viajero llega cansado por la izquierda; la aldeana espera junto al pozo. Plano general.
plano(0, 'c6', 0)
cue(0, 'avatar.face', target=V, emotion='sad', intensity=0.45)
cue(0, 'avatar.face', target=A, emotion='neutral', intensity=0.3)
cue(0, 'avatar.walk', target=V, x=-3, y=-1, speed=0.8)
cue(4, 'avatar.turn', target=A, toward=V)          # la aldeana lo ve llegar
cue(5, 'avatar.face', target=A, emotion='happy', intensity=0.8)

# Acto 2 (5–11 s): saludo. La cámara se acerca a los dos.
plano(5, 'c7', 2400)
cue(6, 'avatar.gesture', target=A, gesture='wave')
cue(6, 'camera.punch', fov=-5, ms=300)
cue(9, 'avatar.turn', target=V, toward=A)
cue(10, 'avatar.face', target=V, emotion='happy', intensity=0.6)
cue(10, 'avatar.gesture', target=V, gesture='bow')

# Acto 3 (12–20 s): él pide agua señalando el pozo; ella asiente y lo guía.
cue(14, 'avatar.turn', target=V, x=POZO[0], y=POZO[1])
cue(16, 'avatar.gesture', target=V, gesture='point')
cue(19, 'avatar.gesture', target=A, gesture='nod')
plano(17, 'c8', 2400)
cue(22, 'avatar.walk', target=A, x=POZO[0] - 2.2, y=POZO[1] - 0.5, speed=0.9)
cue(23, 'avatar.walk', target=V, x=POZO[0] - 5, y=POZO[1] + 1, speed=0.8)

# Acto 4 (24–42 s... en pulsos 24–44): beben, él se sienta a descansar en el banco.
cue(31, 'avatar.turn', target=A, toward=V)
cue(32, 'avatar.face', target=V, emotion='happy', intensity=0.9)
cue(33, 'avatar.walk', target=V, x=BANCO[0], y=BANCO[1], speed=0.8)
plano(33, 'c9', 2600)
cue(37, 'avatar.turn', target=V, x=BANCO[0], y=-40)         # de cara a la cámara
cue(39, 'avatar.gesture', target=V, gesture='sit')
cue(40, 'avatar.face', target=V, emotion='happy', intensity=1.1)

# Acto 5 (44–60 pulsos): ella se despide, se va; él la saluda; la cámara se abre.
cue(46, 'avatar.walk', target=A, x=24, y=-8, speed=0.9)
cue(48, 'avatar.gesture', target=A, gesture='wave')
cue(50, 'avatar.gesture', target=V, gesture='wave')
plano(46, 'c10', 7000)

guion = {'v': 1, 'type': 'script', 'bpm': 120, 'loop': False, 'end': 30000, 'cues': cues}

# ── Escena ────────────────────────────────────────────────────────────────────────────────────
objs = list(base['objects'])
objs.append({'id': 'banco1', 'type': 'bench', 'x': BANCO[0], 'y': BANCO[1], 'lift': 0, 'yaw': 180, 'scale': 1.2, 'visible': True, 'params': {}, 'color': '#8a6a3f'})
camara = {**base['camera'], 'shots': base['camera']['shots'] + [{'id': i, 'name': n, 'pos': list(p), 'target': list(t), 'fov': f} for i, n, p, t, f in ENCUADRES]}
escena = {**base, 'camera': camara, 'name': 'El viajero y el pozo', 'objects': objs, 'avatars': [viajero, aldeana], 'script': guion}
SALIDA.parent.mkdir(parents=True, exist_ok=True)
SALIDA.write_text(json.dumps(escena, ensure_ascii=False), encoding='utf-8')
print('escrito', SALIDA, '·', len(cues), 'eventos')
