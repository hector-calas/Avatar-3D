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

# ── más bailes ──
D_DISCO_ARRIBA = P(arR=148, afR=34, eR=0, arL=38, eL=105, afL=18, tl=-10, hy=-24, abdR=12, abdL=12, kR=-14, kL=-14, hh=-20, sp=3)
D_DISCO_ABAJO = P(arR=22, afR=55, eR=0, arL=38, eL=105, afL=18, tl=8, tt=-16, hy=24, abdR=12, abdL=12, kR=-14, kL=-14, hh=20, sp=3)
BAILES.update({
    'Disco': ('Disco', 600, [
        ('1 Preparación: pies separados y rodillas flojas', 700, P(abdR=12, abdL=12, kR=-14, kL=-14)),
        ('2 Señalar arriba en diagonal, la otra mano en la cintura', 600, D_DISCO_ARRIBA),
        ('3 Bajar el brazo en diagonal hacia el lado contrario', 600, D_DISCO_ABAJO),
        ('4 Señalar arriba con el otro brazo', 600, espejo(D_DISCO_ARRIBA)),
        ('5 Bajar el brazo en diagonal al otro lado', 600, espejo(D_DISCO_ABAJO)),
        ('6 Volver a la posición inicial', 700, P(abdR=12, abdL=12, kR=-14, kL=-14)),
    ]),
    'Sprinkler': ('Sprinkler', 450, [
        ('1 Preparación', 600, P(kR=-14, kL=-14)),
        ('2 Una mano detrás de la cabeza y el otro brazo estirado, girado a un lado', 450, P(arR=92, afR=-8, eR=150, afL=88, arL=6, yaw=-42, hh=10, kR=-14, kL=-14, sp=4)),
        ('3 El brazo avanza un poco, a saltitos', 450, P(arR=92, afR=-8, eR=150, afL=88, arL=6, yaw=-20, hh=5, kR=-14, kL=-14, sp=5)),
        ('4 Un poco más', 450, P(arR=92, afR=-8, eR=150, afL=88, arL=6, yaw=2, kR=-14, kL=-14, sp=5)),
        ('5 Sigue girando', 450, P(arR=92, afR=-8, eR=150, afL=88, arL=6, yaw=24, hh=-5, kR=-14, kL=-14, sp=5)),
        ('6 Hasta el otro lado', 600, P(arR=92, afR=-8, eR=150, afL=88, arL=6, yaw=46, hh=-10, kR=-14, kL=-14, sp=5)),
    ]),
    'Robot': ('Robot', 500, [
        ('1 Preparación: tieso, brazos pegados', 600, P(kR=-2, kL=-2, arR=4, arL=4)),
        ('2 Brazos en ángulo recto, antebrazos hacia arriba', 450, P(arR=88, arL=88, eR=90, eL=90, afR=0, afL=0, kR=-2, kL=-2, sp=6)),
        ('3 Un brazo estirado al frente, la cabeza girada de golpe', 450, P(afR=90, arR=6, eR=0, arL=88, eL=90, hh=42, kR=-2, kL=-2, sp=6)),
        ('4 El otro brazo al frente, la cabeza al otro lado', 450, P(afL=90, arL=6, eL=0, arR=88, eR=90, hh=-42, kR=-2, kL=-2, sp=6)),
        ('5 Los dos brazos doblados, girando el torso en bloque', 450, P(arR=60, arL=60, afR=60, afL=60, eR=90, eL=90, tt=40, kR=-2, kL=-2, sp=6)),
        ('6 Desconectar: brazos caídos y la cabeza baja', 700, P(hp=30, tb=6, kR=-2, kL=-2, sp=2)),
    ]),
    'Pollito': ('Pollito', 380, [
        ('1 Preparación: rodillas dobladas y cuerpo algo inclinado', 600, P(kR=-45, kL=-45, tb=22, lfR=18, lfL=18)),
        ('2 Los codos hacia fuera: las «alas» arriba', 380, P(arR=95, arL=95, afR=-6, afL=-6, eR=150, eL=150, kR=-45, kL=-45, tb=22, lfR=18, lfL=18, hp=14, sp=5)),
        ('3 Las «alas» abajo', 380, P(arR=55, arL=55, afR=-6, afL=-6, eR=150, eL=150, kR=-45, kL=-45, tb=22, lfR=18, lfL=18, hp=-6, sp=5)),
        ('4 Las «alas» arriba', 380, P(arR=95, arL=95, afR=-6, afL=-6, eR=150, eL=150, kR=-45, kL=-45, tb=22, lfR=18, lfL=18, hp=14, sp=5)),
        ('5 Las «alas» abajo', 380, P(arR=55, arL=55, afR=-6, afL=-6, eR=150, eL=150, kR=-45, kL=-45, tb=22, lfR=18, lfL=18, hp=-6, sp=5)),
        ('6 Girar el culito: caderas a un lado', 500, P(arR=75, arL=75, eR=150, eL=150, kR=-45, kL=-45, tb=22, hy=40, tt=-20, lfR=18, lfL=18, sp=4)),
    ]),
    'Caballo': ('Caballo', 450, [
        ('1 Preparación: piernas muy abiertas y rodillas dobladas', 600, P(abdR=34, abdL=34, kR=-58, kL=-58, tb=4)),
        ('2 Una mano al frente como si llevara las riendas, la otra gira arriba', 450, P(abdR=34, abdL=34, kR=-58, kL=-58, afL=58, eL=82, arR=140, eR=22, afR=12, tl=6, sp=3.5)),
        ('3 Salto al otro lado: la pierna izquierda se levanta', 450, P(abdR=30, abdL=22, kR=-62, kL=-90, lfL=34, afL=58, eL=82, arR=150, eR=22, afR=-10, tl=-6, sp=3.5)),
        ('4 La pierna derecha', 450, P(abdR=22, abdL=30, kR=-90, kL=-62, lfR=34, afL=58, eL=82, arR=120, eR=22, afR=30, tl=6, sp=3.5)),
        ('5 La izquierda otra vez', 450, P(abdR=30, abdL=22, kR=-62, kL=-90, lfL=34, afL=58, eL=82, arR=150, eR=22, afR=-10, tl=-6, sp=3.5)),
        ('6 Cierre con las piernas abiertas', 650, P(abdR=34, abdL=34, kR=-58, kL=-58, afL=58, eL=82, arR=140, eR=22, sp=3)),
    ]),
    'Charleston': ('Charleston', 420, [
        ('1 Preparación: pies juntos', 600, P(kR=-8, kL=-8)),
        ('2 Rodillas hacia dentro y manos hacia las rodillas', 420, P(kR=-46, kL=-46, hrR=-28, hrL=-28, afR=48, afL=48, eR=18, eL=18, arR=18, arL=18, tb=16, sp=4)),
        ('3 Patada adelante con la derecha y los brazos abiertos', 420, P(lfR=52, kR=-18, kL=-12, arR=78, arL=78, afR=20, afL=-10, eR=8, eL=8, tl=-6, sp=4)),
        ('4 Rodillas hacia dentro otra vez', 420, P(kR=-46, kL=-46, hrR=-28, hrL=-28, afR=48, afL=48, eR=18, eL=18, arR=18, arL=18, tb=16, sp=4)),
        ('5 Patada adelante con la izquierda', 420, P(lfL=52, kL=-18, kR=-12, arR=78, arL=78, afL=20, afR=-10, eR=8, eL=8, tl=6, sp=4)),
        ('6 Pies juntos', 600, P(kR=-8, kL=-8)),
    ]),
    'Zombi': ('Zombi', 700, [
        ('1 Preparación: encorvado y los brazos colgando', 700, P(tb=14, hp=14, hl=10, kR=-10, kL=-10)),
        ('2 Brazos estirados al frente y la cabeza ladeada', 700, P(afR=92, afL=92, arR=6, arL=6, eR=6, eL=6, tb=16, hl=22, hp=10, kR=-10, kL=-10, sp=2)),
        ('3 Paso lento con la pierna derecha', 700, P(afR=92, afL=92, arR=6, arL=6, eR=12, eL=12, lfR=26, kR=-16, kL=-10, tb=16, hl=22, hp=10, hy=-12, sp=2)),
        ('4 Paso lento con la izquierda', 700, P(afR=92, afL=92, arR=6, arL=6, eR=12, eL=12, lfL=26, kL=-16, kR=-10, tb=16, hl=-22, hp=10, hy=12, sp=2)),
        ('5 Cabeza que se gira arrastrada', 700, P(afR=92, afL=92, arR=6, arL=6, eR=6, eL=6, tb=18, hh=40, hl=-18, hp=14, kR=-10, kL=-10, sp=2)),
        ('6 Brazos caídos otra vez', 700, P(tb=14, hp=14, hl=10, kR=-10, kL=-10, sp=1.5)),
    ]),
})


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
