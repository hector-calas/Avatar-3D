"""Pasos de baile como posturas, al estilo de los vídeos que enseñan a bailar: cada baile es una carpeta con un archivo de postura por paso y una
secuencia que los encadena con su tiempo. Salen en
  Postura y posicion/Bailes/<Baile>/NN_<paso>.json   una postura por paso (Posturas → Cargar)
  Postura y posicion/Bailes/<Baile>/<Baile>.json     la secuencia (Secuencias → Cargar)
Uso:  python tools/bailes/bailes.py
Son pasos genéricos y conocidos (floss, dab, running man, YMCA…), no coreografías completas de ningún creador ni con su música. El avatar no tiene
manos ni dedos, así que los gestos de mano se aproximan con el brazo y el codo. Los ángulos están en el formato corto de las posturas
(docs/izquierda/avatar/posturas.md): arR/arL levantar de lado · afR/afL adelantar · eR/eL codo · twR/twL giro del brazo · lfR/lfL adelantar pierna ·
abdR/abdL apertura · kR/kL rodilla (negativo = doblada) · hrR/hrL giro de la pierna · tb inclinar adelante · tl de lado · tt girar torso · hy girar cadera ·
hh girar cabeza · hp asentir · hl inclinar cabeza · sp rapidez · yaw giro del cuerpo. Todo lo no indicado vale 0.
"""
import json, pathlib, re, sys, unicodedata
RAIZ = pathlib.Path(__file__).resolve().parent.parent.parent
sys.stdout.reconfigure(encoding='utf-8')

BASE = dict(arR=6, arL=6, kR=-6, kL=-6)        # de pie, brazos caídos y las rodillas sin bloquear


def P(**kw):
    """Una postura: la base de pie con los cambios indicados."""
    return {**BASE, **kw}


def espejo(p):
    """La misma postura del otro lado: se intercambian derecha e izquierda y se invierten los giros que dependen del lado."""
    q = {}
    for k, v in p.items():
        if k[-1] == 'R' and k[:-1] + 'L' in ('arL', 'afL', 'eL', 'twL', 'lfL', 'abdL', 'kL', 'hrL'): q[k[:-1] + 'L'] = v
        elif k[-1] == 'L' and k[:-1] + 'R' in ('arR', 'afR', 'eR', 'twR', 'lfR', 'abdR', 'kR', 'hrR'): q[k[:-1] + 'R'] = v
        elif k in ('tl', 'tt', 'hy', 'hh', 'hl', 'yaw'): q[k] = -v
        else: q[k] = v
    return q


# cada paso: (nombre, ms que se mantiene, postura)
D_FLOSS_A = P(afR=85, afL=-48, arR=16, arL=14, eR=4, eL=4, tt=-34, hy=42, tl=7, kR=-26, kL=-26, yaw=-32, sp=3)
D_DAB = P(afR=95, arR=22, eR=150, twR=-30, arL=138, eL=0, afL=10, hp=26, hh=40, tb=12, tl=-6, kR=-14, kL=-14, sp=4)
D_RUN_A = P(lfR=72, kR=-105, kL=-26, afL=75, eL=95, afR=-38, eR=80, tt=-14, tb=8, sp=3.5)
BAILES = {
    'Floss': ('Floss', 450, [
        ('1 Preparación: rodillas flojas y brazos sueltos', 700, P(kR=-22, kL=-22, afR=5, afL=5)),
        ('2 Brazos a un lado y la cadera al otro', 450, D_FLOSS_A),
        ('3 Cambio: ahora al revés', 450, espejo(D_FLOSS_A)),
        ('4 Otra vez al primer lado', 450, D_FLOSS_A),
        ('5 Otra vez al contrario', 450, espejo(D_FLOSS_A)),
        ('6 Cierre con los brazos cruzados al frente', 700, P(afR=35, afL=35, eR=70, eL=70, kR=-14, kL=-14)),
    ]),
    'Dab': ('Dab', 600, [
        ('1 Preparación: de pie, mirando al frente', 700, P(kR=-14, kL=-14)),
        ('2 Un brazo se dobla delante de la cara', 500, P(afR=70, arR=14, eR=135, arL=40, eL=10, hp=24, kR=-14, kL=-14, tb=8, sp=3)),
        ('3 DAB: la cabeza al codo y el otro brazo en diagonal', 800, D_DAB),
        ('4 Volver a la posición inicial', 600, P(kR=-14, kL=-14)),
        ('5 DAB al otro lado', 800, espejo(D_DAB)),
        ('6 Volver a la posición inicial', 600, P(kR=-14, kL=-14)),
    ]),
    'Running_man': ('Running man', 400, [
        ('1 Preparación: rodillas flojas', 600, P(kR=-22, kL=-22, afR=25, afL=25, eR=70, eL=70)),
        ('2 Rodilla derecha arriba, brazos contrarios', 400, D_RUN_A),
        ('3 Cambio de pierna: rodilla izquierda arriba', 400, espejo(D_RUN_A)),
        ('4 Rodilla derecha arriba', 400, D_RUN_A),
        ('5 Rodilla izquierda arriba', 400, espejo(D_RUN_A)),
        ('6 Para y vuelve a la posición inicial', 700, P(kR=-22, kL=-22, afR=25, afL=25, eR=70, eL=70)),
    ]),
    'YMCA': ('YMCA', 900, [
        ('1 Preparación: de pie, pies separados', 800, P(abdR=8, abdL=8)),
        ('2 Y: los dos brazos arriba, abiertos en uve', 900, P(arR=128, arL=128, abdR=8, abdL=8)),
        ('3 M: codos hacia fuera y las manos sobre la cabeza', 900, P(arR=85, arL=85, afR=20, afL=20, eR=150, eL=150, abdR=8, abdL=8)),
        ('4 C: un brazo curvado sobre la cabeza', 900, P(arR=150, afR=35, eR=95, arL=20, tl=14, abdR=8, abdL=8)),
        ('5 A: los brazos arriba, casi juntos', 900, P(arR=158, arL=158, afR=12, afL=12, eR=14, eL=14, abdR=8, abdL=8)),
        ('6 Brazos abajo y empezar otra vez', 800, P(abdR=8, abdL=8)),
    ]),
}


def limpio(texto):
    t = unicodedata.normalize('NFKD', texto).encode('ascii', 'ignore').decode()
    return re.sub(r'[^A-Za-z0-9]+', '_', t).strip('_')


def escribir():
    base = RAIZ / 'Postura y posicion' / 'Bailes'
    total = 0
    for carpeta, (nombre, _beat, pasos) in BAILES.items():
        d = base / carpeta; d.mkdir(parents=True, exist_ok=True)
        steps = []
        for i, (paso, ms, pose) in enumerate(pasos, 1):
            (d / f'{i:02d}_{limpio(paso.split(" ", 1)[1].split(":")[0])}.json').write_text(
                json.dumps({'v': 2, 'type': 'posture', 'name': f'{nombre}: {paso}', 'pose': pose}, ensure_ascii=False), encoding='utf8')
            steps.append({'name': paso, 'holdMs': ms, 'pose': pose}); total += 1
        (d / f'{carpeta}.json').write_text(json.dumps({'v': 2, 'type': 'sequence', 'name': nombre, 'loop': True, 'relative': False, 'steps': steps}, ensure_ascii=False), encoding='utf8')
        print(f'{nombre}: {len(pasos)} pasos, {sum(p[1] for p in pasos) / 1000:.1f} s')
    print(f'{total} posturas en {len(BAILES)} bailes')


if __name__ == '__main__':
    escribir()
