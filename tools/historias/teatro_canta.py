"""Genera «Noche de ópera»: un teatro con una cantante en el escenario y un público variado hecho de estatuas
(avatares congelados, ver docs/derecha/mundo/objetos.md «Estatuas»). Escena con guion de 26 s (120 BPM).

Uso:  python tools/historias/teatro_canta.py [salida.json]
      python tools/grabar_toma.py Escena/Historias/teatro_canta.json --segundos 26 --salida Videos/teatro_canta.mp4

El origen es el centro del escenario (la tarima); el público está delante (y negativa) mirando a +y, y la cámara general
mira desde el patio de butacas. La cantante es el avatar 0 y canta con `avatar.speak` (la boca se mueve; no hay sonido).
Coordenadas del escenario: x a la derecha, y hacia el fondo, z arriba.
"""
import json, math, random, sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios'))
from lib import Escena, mirar_a   # noqa: E402

SALIDA = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'Escena' / 'Historias' / 'teatro_canta.json'
rng = random.Random(2026)

# ── Formato corto de postura → claves del avatar (las de src/state/avatarState.js) ──────────────────
POSE = {'arR': 'poseArmRaiseR', 'arL': 'poseArmRaiseL', 'afR': 'poseArmFwdR', 'afL': 'poseArmFwdL', 'eR': 'poseElbowR', 'eL': 'poseElbowL',
        'lfR': 'poseLegFwdR', 'lfL': 'poseLegFwdL', 'kR': 'poseKneeR', 'kL': 'poseKneeL', 'tb': 'poseTorsoBend', 'tl': 'poseTorsoLean',
        'tt': 'poseTorsoTwist', 'hh': 'poseHeadTurn', 'hp': 'poseHeadNod', 'hl': 'poseHeadTilt'}
pose = lambda **p: {POSE[k]: v for k, v in p.items()}
SENTADO = dict(lfR=90, lfL=90, kR=-90, kL=-90)

# ── Escena: el teatro ───────────────────────────────────────────────────────────────────────────────
e = Escena('teatro_canta', 'Historias', 'Noche de ópera')
e.piso('Madera oscura', tam=40, color='#3a2418')
e.degradado('#2b0f1c', '#04020a', 0.9)
e.luz('Interior cálido')
C = dict(centro_ok=True)
e.etapa('El escenario')
e.obj('platform', 0, 2, color='#4a2c1c', length=20, width=12, height=1.4, **C)                       # el escenario
e.obj('platform', 0, -4.6, color='#3a2218', length=20, width=1.6, height=0.6, **C)                    # la boca del escenario
e.obj('block', 0, 8.3, 1.4, color='#1a1020', shape='box', sx=20, sy=13, sz=0.5, **C)                  # el fondo
e.etapa('Cortinas y arco')
for sg in (-1, 1):
    e.obj('block', sg * 7.8, 7.4, 1.4, color='#8c1530', shape='box', sx=4.4, sy=12, sz=0.9, **C)      # cortinas laterales
    e.obj('block', sg * 4.6, 7.2, 1.4, color='#a01a38', shape='box', sx=2.0, sy=12, sz=0.9, **C)
    e.obj('column', sg * 10.8, -3.8, color='#d8c08a', color2='#d8c08a', height=14, radius=0.7, **C)   # el arco del proscenio
    e.obj('block', sg * 10.8, -3.8, 14, color='#b89850', shape='box', sx=1.8, sy=0.8, sz=1.8, **C)
    e.obj('block', sg * 5.8, -3.8, 14, color='#b89850', shape='box', sx=12, sy=1.6, sz=1.2, **C)          # dintel
    e.obj('block', sg * 5.8, -3.6, 12.4, color='#8c1530', shape='box', sx=12, sy=1.6, sz=0.8, **C)        # cenefa roja
e.obj('block', 0, 8.0, 1.4, color='#d8b24a', shape='box', sx=9, sy=0.3, sz=0.3, **C)                  # adorno dorado del fondo
e.etapa('Focos y micrófono')
for x, c in zip((-9, -5, -1.5, 1.5, 5, 9), ('#ff7ab8', '#ffd24a', '#7ad8ff', '#7ad8ff', '#ffd24a', '#ff7ab8')):   # focos sobre el escenario
    e.obj('lamp', x, 1.5, 12, color=c, color2='#1c1c20', height=1.2, shadeW=1.4, shadeH=0.9, **C)
e.obj('block', 0.9, 0.2, 1.4, color='#1c1c20', shape='cyl', sx=0.2, sy=4.2, sz=0.2, **C)            # el micrófono
e.obj('block', 0.9, 0.2, 5.5, color='#2a2a30', shape='sphere', sx=0.4, sy=0.55, sz=0.4, **C)
# patio de butacas: tres filas de siete sillas mirando al escenario
e.etapa('Butacas')
FILAS = [-9.5, -12.5, -15.5]
SILLAS = [(-9 + 3 * i, y) for y in FILAS for i in range(7)]
for x, y in SILLAS:
    e.obj('chair', x, y, yaw=mirar_a(x, y, x, y + 10), color='#7a1428', height=1.4, width=1.7, backH=2, **C)
n_sin_estatuas = len(e.objetos)

# ── El público: estatuas variadas ────────────────────────────────────────────────────────────────────
FORMAS = ['sphere', 'box', 'pyramid', 'oval', 'pear', 'diamond', 'heart', 'square', 'cylinder']
PELOS_M = ['short', 'bangs', 'quiff', 'parted', 'mohawk', 'afro', 'none']
PELOS_F = ['long', 'bob', 'wavy', 'bun', 'pigtails', 'braid', 'pony', 'longfringe', 'afro']
PIELES = ['#f2c9a8', '#e8b494', '#d6a07a', '#b97c55', '#8d5a3b', '#6b4229', '#f6d7bd']
CABELLOS = ['#1c1410', '#2b1d17', '#4a3322', '#7a4a2a', '#a8742f', '#d9b25a', '#8a8a8a', '#c9c9c9', '#7a1f2b', '#2a4a8c']
ROPAS = ['#c0392b', '#2e6fa3', '#2f7d4f', '#d9a21b', '#6b3fa0', '#e87fa2', '#e8e4d8', '#2b2b33', '#3aa6a0', '#a0522d']
TOPS = ['tshirt', 'longsleeve', 'shirt', 'jacket', 'vest', 'tank', 'coat', 'tunicShort']
BOTTOMS = ['pants', 'long', 'baggy', 'capri', 'flare']
ZAPATOS = ['sneakers', 'boots', 'sandals']
CEJAS = ['natural', 'thick', 'thin', 'arched', 'straight', 'angular', 'bushy']
OJOS = ['normal', 'big', 'small', 'almond', 'droopy', 'cat']
BOCAS = ['normal', 'full', 'wide', 'small', 'smirk', 'grin']
NARICES = ['normal', 'small', 'aquiline', 'wide', 'long']
CARAS = {   # poses faciales (los mismos parámetros que emotions.js)
    'alegre': {'eyeOpen': 0.78, 'squint': 0.5, 'browHeight': 0.25, 'browTilt': 0.1, 'smile': 0.95, 'mouthOpen': 0.3, 'mouthWidth': 0.6, 'blush': 0.35, 'pupil': 1.1},
    'asombro': {'eyeOpen': 1, 'browHeight': 1, 'browTilt': 0.1, 'smile': 0, 'mouthOpen': 0.85, 'mouthWidth': -0.55, 'pupil': 0.8},
    'sereno': {'eyeOpen': 0.72, 'smile': 0.35},
    'emocion': {'eyeOpen': 0.85, 'squint': 0.2, 'browHeight': 0.5, 'smile': 0.8, 'mouthOpen': 0.5, 'mouthWidth': 0.4, 'blush': 0.5, 'pupil': 1.2},
}
# gestos del público (formato corto)
GESTOS = {
    'aplaude': dict(afR=55, afL=55, eR=100, eL=100),
    'vitorea': dict(arR=145, arL=145, eR=15, eL=15),
    'saluda': dict(arR=150, eR=20),
    'escucha': dict(tb=6),
    'comenta': dict(tb=4, hh=35, hl=8),
    'puno': dict(afR=100, eR=100),
}

def persona(nombre, sexo, sentado, gesto, cara, ninio=False):
    mujer = sexo > 0
    a = {'v': 2, 'name': nombre, 'sex': sexo, 'shape': rng.choice(FORMAS), 'skin': rng.choice(PIELES),
         'hair': rng.choice(PELOS_F if mujer else PELOS_M), 'hairColor': rng.choice(CABELLOS),
         'brows': rng.choice(CEJAS), 'eyes': rng.choice(OJOS), 'mouth': rng.choice(BOCAS), 'nose': rng.choice(NARICES),
         'topWear': rng.choice(TOPS), 'bottomWear': 'none' if rng.random() < 0.12 else rng.choice(BOTTOMS), 'shoes': rng.choice(ZAPATOS),
         'clothColor': rng.choice(ROPAS), 'pantsColor': rng.choice(['#2b2b33', '#2f4a6b', '#4a4034', '#6b6b73', '#3a2a1e']), 'shoeColor': rng.choice(['#2b1e14', '#1c1c20', '#e8e4d8']),
         'bodyType': round(rng.uniform(0.2, 0.7), 2), 'shoulderW': round(rng.uniform(0.6, 0.85), 2)}
    if mujer: a.update(bustSize=round(rng.uniform(0.1, 0.5), 2), hipW=round(rng.uniform(0.62, 0.75), 2), lipColor=rng.choice(['#b8584f', '#c0405a', '#a04050']))
    elif rng.random() < 0.35: a.update(beard=rng.choice(['stubble', 'goatee', 'short', 'full']), facialHairColor=a['hairColor'])
    if not ninio:   # un poco de variedad de estatura
        k = rng.uniform(0.93, 1.07); a.update(thighLen=round(1.5 * k, 2), shinLen=round(1.3 * k, 2))
    else:           # un niño: piernas, tronco y brazos cortos
        a.update(thighLen=0.95, shinLen=0.85, torsoLen=0.62, upperArmLen=0.6, forearmLen=0.55, neckLen=0.16, headW=0.95)
        a['bottomWear'], a['topWear'] = 'shorts', 'tshirt'
    p = {**(SENTADO if sentado else {}), **GESTOS[gesto]}
    if gesto == 'comenta': p['hh'] = rng.choice([-35, 35])
    a.update(pose(**p))
    a['pose'] = CARAS[cara]
    return a

def estatua(a, x, y, yaw, n):
    return {'id': f'o{n}', 'type': 'statue', 'visible': True, 'x': round(x, 2), 'y': round(y, 2), 'lift': 0, 'yaw': round(yaw, 1), 'scale': 1,
            'color': '#ffffff', 'color2': '#ffffff', 'color3': '#ffffff', 'params': {}, 'statue': {'actor': a}}

etapa_publico = len(e.objetos)
estatuas, k = [], len(e.objetos)
def anade(a, x, y, yaw):
    global k
    k += 1; estatuas.append(estatua(a, x, y, yaw, k))

nombres = iter(['Ana', 'Luis', 'Marta', 'Omar', 'Lucía', 'Pablo', 'Rosa', 'Iván', 'Elena', 'Jorge', 'Nuria', 'Hugo', 'Sara', 'Raúl', 'Inés', 'Tomás', 'Clara', 'Víctor', 'Noa', 'Diego', 'Paula', 'Álex', 'Irene', 'Marcos', 'Eva', 'Sergio', 'Lola', 'Mateo'])
gestos_sent = ['aplaude'] * 5 + ['vitorea'] * 3 + ['escucha'] * 4 + ['comenta'] * 2 + ['saluda'] * 2
for i, (x, y) in enumerate(SILLAS):
    if rng.random() < 0.15: continue                      # un asiento vacío
    g = rng.choice(gestos_sent)
    anade(persona(next(nombres), rng.choice([-1, 1, 1, 0.5, -0.5]), True, g, rng.choice(['alegre', 'alegre', 'sereno', 'emocion', 'asombro'])), x, y, mirar_a(x, y, x, y + 10))
# de pie, al fondo y en los pasillos: los más entusiastas, y dos niños junto al escenario
for x, y in [(-10, -20), (-5.5, -20.6), (-1, -19.8), (3.5, -20.8), (8, -20.2), (11.5, -20.5)]:
    x += rng.uniform(-0.6, 0.6)
    anade(persona(next(nombres), rng.choice([-1, 1]), False, rng.choice(['vitorea', 'aplaude', 'puno', 'saluda']), rng.choice(['emocion', 'alegre'])), x, y, mirar_a(x, y, 0, 2))
for x in (-11, 11):
    anade(persona(next(nombres), rng.choice([-1, 1]), False, 'vitorea', 'asombro', ninio=True), x, -7.4, mirar_a(x, -7.4, 0, 2))

# ── La cantante ─────────────────────────────────────────────────────────────────────────────────────
cantante = {'v': 2, 'name': 'Diva', 'avatarX': 0, 'avatarY': 2, 'avatarYaw': 0, 'sex': 1, 'shape': 'heart', 'skin': '#e0a888',
            'hair': 'wavy', 'hairColor': '#8a1d3c', 'brows': 'arched', 'eyes': 'cat', 'mouth': 'full', 'lipColor': '#c0203c', 'nose': 'small',
            'bustSize': 0.35, 'hipW': 0.72, 'waistW': 0.4, 'shoulderW': 0.68,
            'topWear': 'tunicShort', 'bottomWear': 'capri', 'shoes': 'boots', 'beltOn': True,
            'clothColor': '#d4237a', 'pantsColor': '#15151c', 'shoeColor': '#c9a34a', 'beltColor': '#d8b24a'}

# ── Guion (120 BPM: un pulso = 0,5 s) ───────────────────────────────────────────────────────────────
cues = []
def cue(b, do, **kw): cues.append({'b': b, 'do': do, **kw})
def estar(b, **p): cue(b, 'avatar.set', target=0, patch=pose(**p))
def cara(b, emocion, i=1): cue(b, 'avatar.face', target=0, emotion=emocion, intensity=i)
C_ANCHO, C_CANTANTE, C_COSTADO, C_PUBLICO = 'c5', 'c6', 'c7', 'c8'
def plano(b, id, ms=0): cue(b, 'camera.shot', shot=id, move=ms)   # cortes secos: un travelling entre planos atravesaría el decorado

plano(0, C_PUBLICO); cara(0, 'neutral', 0.3); estar(0, tb=2)
plano(1, C_ANCHO)
cue(3, 'avatar.gesture', target=0, gesture='bow')                       # saluda al público
cara(4, 'happy', 0.8); plano(4, C_CANTANTE)
cue(5, 'avatar.speak', target=0, on=True)                               # empieza a cantar
estar(5, afR=50, afL=50, eR=105, eL=105, hp=-4)                         # las manos junto al pecho
estar(8, afR=50, afL=50, eR=105, eL=105, tl=7, hl=9)
estar(10, afR=55, afL=45, eR=100, eL=105, tl=-7, hl=-9)
estar(12, afR=50, afL=50, eR=105, eL=105, tl=7, hl=9, hp=-6)
estar(14, afR=40, afL=60, eR=110, eL=95, tl=-6, hl=-8)
# estribillo 1: brazos arriba, la cámara se va al costado
plano(16, C_COSTADO); cara(16, 'happy', 1.2)
estar(16, arR=150, arL=150, eR=15, eL=15, tl=0, hp=-10)
for b in (16, 18, 20, 22): cue(b, 'camera.punch', fov=-4, ms=300)
estar(19, arR=145, arL=120, eR=20, eL=40, tl=8, hl=10, hp=-8)
estar(21, arR=120, arL=145, eR=40, eL=20, tl=-8, hl=-10, hp=-8)
# estrofa 2: un brazo hacia el público
plano(24, C_ANCHO); cara(24, 'happy', 0.9)
estar(24, arR=85, arL=20, afR=25, eR=10, eL=10, tl=6, hh=-12)
estar(27, arR=85, arL=85, afR=25, afL=25, eR=10, eL=10, tl=-6, hh=12)
estar(30, afR=50, afL=50, eR=105, eL=105, tl=4, hp=-5, hh=0)
plano(32, C_CANTANTE)
# estribillo final
cara(34, 'happy', 1.4); plano(34, C_PUBLICO)
estar(34, arR=155, arL=155, eR=10, eL=10, tl=0, hp=-12)
for b in (34, 36, 38, 40): cue(b, 'camera.punch', fov=-5, ms=300)
estar(37, arR=145, arL=110, eR=20, eL=60, tl=9, hl=11, hp=-10)
estar(39, arR=110, arL=145, eR=60, eL=20, tl=-9, hl=-11, hp=-10)
plano(42, C_ANCHO)
# final
cue(44, 'avatar.speak', target=0, on=False)
estar(44, afR=0, afL=0, arR=0, arL=0, eR=0, eL=0, tl=0, hl=0, hp=0, hh=0)
cue(45, 'avatar.gesture', target=0, gesture='bow'); cara(45, 'happy', 1.1)
cue(49, 'avatar.gesture', target=0, gesture='wave')
guion = {'v': 1, 'type': 'script', 'bpm': 120, 'loop': False, 'end': 26000, 'cues': cues}

# ── Cámaras y salida ────────────────────────────────────────────────────────────────────────────────
e.camaras_base(general=((0, -36, 13), (0, 2, 5), 50), avatares=((0, -28, 9.5), (0, 2, 6), 30), esquina=((-26, -22, 11), (0, 0, 5), 46),
               extra=[('Escenario ancho', (0, -36, 19), (0, 1, 4), 46), ('Cantante', (0, -27, 10.5), (0, 2, 6.4), 21),
                      ('Costado', (-15, -14, 10), (0, 1.5, 6.2), 44), ('Público', (3.5, 5.5, 9), (0, -13, 5), 58)])
d = e.a_dict()
d['objects'] = d['objects'] + estatuas
d['avatars'] = [cantante]
d['script'] = guion
if not e.validar(): print('ERRORES:', e.errores)
if e.avisos: print('avisos:', e.avisos)
SALIDA.parent.mkdir(parents=True, exist_ok=True)
SALIDA.write_text(json.dumps(d, ensure_ascii=False), encoding='utf-8')
from lib import escribir_registro   # noqa: E402
REG = escribir_registro('teatro_canta', d['objects'], {**dict(e._etapas), etapa_publico: 'El público'})   # Registros/teatro_canta.json: el teatro se levanta objeto a objeto
print('registro', REG)
print('escrito', SALIDA, '·', len(d['objects']), 'objetos (', len(estatuas), 'estatuas ) ·', len(cues), 'eventos')
