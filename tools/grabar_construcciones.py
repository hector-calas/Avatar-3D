"""Graba a vídeo la CONSTRUCCIÓN de varias escenas, una detrás de otra, en un solo archivo.

Uso:
  python tools/grabar_construcciones.py                                  # las 10 escenas elegidas, a 4×
  python tools/grabar_construcciones.py --escenas egipto,foro_romano     # otras (nombres de Escena/**/<nombre>.json)
  python tools/grabar_construcciones.py --velocidad 2 --salida Videos/obra.mp4
  python tools/grabar_construcciones.py --vel-camara 0                    # cámara fija
  python tools/grabar_construcciones.py --vista                           # una imagen de cada escena con el plano maestro (ajustar el encuadre)
  python tools/grabar_construcciones.py --espera 1.5                      # con 1,5 s de avance de la escena terminada
  python tools/grabar_construcciones.py --escenas patio_castillo --maximo 3   # prueba corta (3 s por escena)

Por cada escena: carga la escena, va a su encuadre «General», carga su registro (Registros/<nombre>.json), lo
reproduce a la velocidad pedida (mientras la cámara gira alrededor de la obra con una orden `camera.orbit` del guion) y saca un fotograma del lienzo cada 1/fps de segundo con un RELOJ FALSO (como
tools/grabar_toma.py: el vídeo sale fluido aunque el equipo dibuje lento). Cada escena lleva su título al
principio. Compila antes con `npx cross-env SINGLE=1 vite build`. Requiere playwright, pillow y ffmpeg.
Los registros se hacen con `python tools/escenarios/construir.py --registros` y `registros_de_escenas.py`.
"""
import argparse, base64, json, math, pathlib, shutil, subprocess, sys, time
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[1]
sys.stdout.reconfigure(encoding='utf-8')
# las diez elegidas: obras de arquitectura e historia, que son las que más se disfrutan viéndolas levantarse
DEFECTO = 'campamento_romano,egipto,templo_budista,grecia,parque_europeo,aldea_medieval,patio_castillo,templo_japones,foro_romano,rio_puente'
ENCUADRES = ('General', 'Vista general')   # el primero que tenga la escena

# Vestuario de cada escena (con la ropa que tiene la aplicación: clothes.js). Se pone en el avatar de la copia temporal de la
# escena que se graba; los archivos de escena no cambian. Las claves son las del estado del avatar (avatarState.js).
TUNICA = dict(topWear='tunicShort', bottomWear='none', shoes='sandals', beltOn=True)
VESTUARIOS = {
    'campamento_romano': {**TUNICA, 'clothColor': '#a8322a', 'beltColor': '#5a3a22', 'shoeColor': '#5a3a22'},           # legionario: túnica roja, cíngulo y sandalias de cuero
    'egipto': {**TUNICA, 'clothColor': '#f1ead2', 'beltColor': '#d8b13a', 'shoeColor': '#c9a56a'},                       # lino claro con cinturón dorado
    'templo_budista': dict(topWear='tunicLong', bottomWear='none', shoes='none', beltOn=False, clothColor='#d9822b'),    # hábito azafrán, descalzo
    'grecia': dict(topWear='tunic', bottomWear='none', shoes='sandals', beltOn=True, clothColor='#f4efe2', beltColor='#8b6b3d', shoeColor='#8a6a3a'),   # quitón
    'parque_europeo': dict(topWear='longsleeve', bottomWear='long', shoes='boots', beltOn=False, clothColor='#4a7a5a', pantsColor='#3a3f4a', shoeColor='#3b2a1e'),
    'aldea_medieval': dict(topWear='tunicLong', bottomWear='none', shoes='boots', beltOn=True, clothColor='#7a5a3a', beltColor='#3a2a1e', shoeColor='#3b2a1e'),   # campesino
    'patio_castillo': dict(topWear='tunicLong', bottomWear='none', shoes='boots', beltOn=True, clothColor='#7a1f2a', beltColor='#d8b13a', shoeColor='#2a1e16'),  # cortesano
    'templo_japones': dict(topWear='gi', bottomWear='gipants', shoes='none', beltOn=True, clothColor='#f2f2ee', pantsColor='#f2f2ee', beltColor='#141414'),    # karategi
    'foro_romano': dict(topWear='tunicLong', bottomWear='none', shoes='sandals', beltOn=True, clothColor='#f1ead8', beltColor='#8a3b2e', shoeColor='#8a6a3a'),  # túnica clara
    'rio_puente': dict(topWear='longsleeve', bottomWear='long', shoes='boots', beltOn=False, clothColor='#c0702f', pantsColor='#2f4a6b', shoeColor='#3b2a1e'),  # senderista
}

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--escenas', default=DEFECTO, help='nombres separados por comas')
ap.add_argument('--velocidad', type=int, default=4, choices=[1, 2, 4])
ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--ancho', type=int, default=1280)
ap.add_argument('--alto', type=int, default=720)
ap.add_argument('--salida', default='Videos/construcciones.mp4')
ap.add_argument('--crf', type=int, default=20)
ap.add_argument('--vel-camara', type=float, default=8, help='grados por segundo que gira la cámara alrededor de la obra (0 = cámara fija; negativo, al revés). 8 es suave; a 30 o más da mareo')
ap.add_argument('--tablero', type=float, default=40, help='radio del piso, el MISMO en todas las escenas (cada una conserva su tipo de piso, forma, colores, cielo y luz); 40 es el máximo')
ap.add_argument('--cam-dist', type=float, default=80, help='plano maestro: distancia horizontal de la cámara al objetivo')
ap.add_argument('--cam-alt', type=float, default=33, help='plano maestro: altura de la cámara')
ap.add_argument('--cam-fov', type=float, default=52, help='plano maestro: campo de visión')
ap.add_argument('--cam-objetivo', default='0,8,3', help='plano maestro: punto al que mira la cámara (x,y,z del escenario)')
ap.add_argument('--vista', action='store_true', help='solo una imagen de cada escena con el plano maestro (Videos/_vista/), para ajustar el encuadre; no hace vídeo')
ap.add_argument('--espera', type=float, default=0, help='segundos con la escena terminada (avance, con su título) antes de que se vacíe y empiece a construirse')
ap.add_argument('--final', type=float, default=3.0, help='segundos con la escena terminada')
ap.add_argument('--maximo', type=float, default=0, help='solo para pruebas: corta cada escena a estos segundos de construcción')
a = ap.parse_args()

ffmpeg = shutil.which('ffmpeg') or ('C:/ffmpeg/bin/ffmpeg.exe' if pathlib.Path('C:/ffmpeg/bin/ffmpeg.exe').exists() else None)
if not ffmpeg: sys.exit('No encuentro ffmpeg (ponlo en el PATH).')
FUENTE = pathlib.Path('C:/Windows/Fonts/arial.ttf')
salida = (RAIZ / a.salida).resolve(); salida.parent.mkdir(parents=True, exist_ok=True)
trabajo = RAIZ / 'Videos' / '_construcciones'
shutil.rmtree(trabajo, ignore_errors=True); trabajo.mkdir(parents=True)


def duracion_replay(log, vel):
    """Segundos que tarda useBuildLog.play en reproducir el registro (400 ms al empezar, pausas de hasta 1,5 s, 400 ms al acabar)."""
    ms, e = 400, log['entries']
    for i in range(len(e) - 1): ms += min(1500, max(0, e[i + 1]['ms'] - e[i]['ms'])) / vel
    return (ms + 400) / 1000


def grabar(nombre, idx, fase0=0.0):
    f = next(iter(RAIZ.glob(f'Escena/**/{nombre}.json')), None)
    r = RAIZ / 'Registros' / f'{nombre}.json'
    if not f or not r.exists(): sys.exit(f'Falta la escena o su registro: {nombre}')
    escena = json.loads(f.read_text(encoding='utf-8')); log = json.loads(r.read_text(encoding='utf-8'))
    titulo = escena.get('name') or nombre
    shot = next((s['name'] for n in ENCUADRES for s in escena['camera']['shots'] if s['name'] == n), None)
    seg = duracion_replay(log, a.velocidad)
    if a.maximo: seg = min(seg, a.maximo)
    total = a.espera + seg + (0 if a.maximo else a.final)
    n = 2 if a.vista else math.ceil(total * a.fps)
    carpeta = trabajo / f'{idx:02d}_{nombre}'; carpeta.mkdir()
    copia = dict(escena)
    copia['floor'] = {**escena['floor'], 'params': {**escena['floor']['params'], 'size': a.tablero}}    # el mismo tamaño de escenario en todas
    if nombre in VESTUARIOS: copia['avatars'] = [{'v': 2, 'name': '', **VESTUARIOS[nombre]}]   # el avatar de la escena lleva su ropa
    cx, cy, cz = [float(v) for v in a.cam_objetivo.split(',')]
    fase = math.radians(fase0)
    # plano maestro: el mismo en todas las escenas (misma distancia, altura, objetivo y campo de visión); solo cambia el ángulo
    # alrededor del objetivo, que continúa el de la escena anterior. (La cámara orbita con X = centro + sen·r, Y(escenario) = centro − cos·r.)
    copia['camera'] = {**escena['camera'], 'shots': [*escena['camera']['shots'], {'id': 'cmaestro', 'name': 'Plano maestro',
                       'pos': [round(cx + math.sin(fase) * a.cam_dist, 2), round(cy - math.cos(fase) * a.cam_dist, 2), a.cam_alt], 'target': [cx, cy, cz], 'fov': a.cam_fov}]}
    shot = 'Plano maestro'
    fase_fin = fase0 + a.vel_camara * (n / a.fps + 0.3)   # lo que habrá girado al final (la órbita arranca 0,3 s antes del primer fotograma)
    if a.vel_camara:
        orbita = {'t': 0, 'do': 'camera.orbit', 'center': [cx, cy, cz], 'radius': a.cam_dist, 'height': a.cam_alt, 'speed': a.vel_camara, 'fov': a.cam_fov}
        copia['script'] = {'v': 1, 'type': 'script', 'bpm': 120, 'loop': False, 'end': round(total * 1000) + 500, 'cues': [orbita]}
    cargar = trabajo / f'{idx:02d}_{nombre}.escena.json'
    cargar.write_text(json.dumps(copia), encoding='utf-8')
    print(f'[{idx}] {titulo}: {len(log["entries"])} pasos, construcción {seg:.1f} s, {n} fotogramas, cámara de {fase0:.0f}° a {fase_fin:.0f}°', flush=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = b.new_page(locale='es-ES', viewport={'width': a.ancho, 'height': a.alto}, device_scale_factor=1)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.clock.install(time=0)                                   # reloj falso (corre solo mientras se carga)
        pg.goto((RAIZ / 'dist' / 'index.html').as_uri()); pg.wait_for_timeout(2000)
        pg.mouse.click(343, 28); pg.wait_for_timeout(400)           # menú Archivo
        pg.locator('.file-group:has-text("Escena (piso") input[type=file]').first.set_input_files(str(cargar)); pg.wait_for_timeout(4500)
        pg.mouse.click(343, 28); pg.wait_for_timeout(300)
        pg.get_by_role('tab', name='Cámara', exact=True).click(); pg.wait_for_timeout(300)   # pestaña Cámara
        pg.locator('aside.sidebar-right .section-head', has_text='Encuadres').first.click(); pg.wait_for_timeout(200)
        if shot: pg.locator('aside.sidebar-right button', has_text=shot).first.click(); pg.wait_for_timeout(3200)
        pg.locator('aside.sidebar-right .section-head', has_text='Cámara').nth(0).click(); pg.wait_for_timeout(200)
        try: pg.get_by_label('Mostrar ayudas de edición').uncheck()   # sin ejes ni aro en el vídeo
        except Exception: pass
        pg.get_by_role('tab', name='Objetos', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('aside.sidebar-right .section-head', has_text='Registro de construcción').first.click(); pg.wait_for_timeout(200)
        pg.locator('aside.sidebar-right input[type=file]').last.set_input_files(str(r)); pg.wait_for_timeout(700)
        pg.get_by_role('button', name=f'{a.velocidad}×', exact=True).click()
        ahora = pg.evaluate('Date.now()'); pg.clock.pause_at(ahora + 50); pg.wait_for_timeout(300)   # desde aquí el tiempo solo avanza con run_for
        if a.vel_camara and shot:   # arranca el guion (la órbita) con el reloj parado: empieza con el primer fotograma
            pg.get_by_role('tab', name='Guion', exact=True).click()
            pg.locator('aside.sidebar-right .section-head', has_text='Guion').first.click()
            pg.evaluate("() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Reproducir guion'))?.click()")
            pg.get_by_role('tab', name='Objetos', exact=True).click()   # al volver, los bloques plegables y la velocidad se reinician
            pg.locator('aside.sidebar-right .section-head', has_text='Registro de construcción').first.click()
            pg.get_by_role('button', name=f'{a.velocidad}×', exact=True).click()
        pg.add_style_tag(content='.sidebar { display: none !important }')   # oculta las barras (con los iconos): el lienzo ocupa la ventana
        pg.wait_for_timeout(300); pg.clock.run_for(300)
        t0, previo, lanzado = time.time(), 0, a.vista
        for i in range(n):
            t = round((i + 1) * 1000 / a.fps)
            if not lanzado and t / 1000 >= a.espera:
                pg.evaluate("() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('▶ Reproducir') && !b.textContent.includes('todas'))?.click()")
                lanzado = True
            pg.clock.run_for(t - previo); previo = t
            datos = pg.evaluate("() => document.querySelector('canvas').toDataURL('image/jpeg', 0.93)")
            (carpeta / f'{i:05d}.jpg').write_bytes(base64.b64decode(datos.split(',')[1]))
            if i % 90 == 0: print(f'     fotograma {i}/{n}  ({time.time() - t0:.0f} s)', flush=True)
        b.close()
    if errs: print('     errores de la página:', errs[:3])
    if a.vista:
        v = RAIZ / 'Videos' / '_vista'; v.mkdir(parents=True, exist_ok=True)
        shutil.copy(carpeta / f'{n - 1:05d}.jpg', v / f'{idx:02d}_{nombre}.jpg'); shutil.rmtree(carpeta, ignore_errors=True)
        return None, fase_fin
    # el segmento de esta escena, con su título al principio
    vf = 'format=yuv420p'
    if FUENTE.exists():
        (carpeta / 'titulo.txt').write_text(titulo, encoding='utf-8')
        vf = (f"drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':textfile='{(carpeta / 'titulo.txt').as_posix().replace(':', chr(92) + ':')}':"
              "fontsize=40:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=48:y=h-110:enable='between(t,0,3.5)',format=yuv420p")
    seg_mp4 = trabajo / f'{idx:02d}_{nombre}.mp4'
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', str(carpeta / '%05d.jpg'), '-vf', vf,
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', str(a.crf), '-r', str(a.fps), str(seg_mp4)], check=True)
    shutil.rmtree(carpeta, ignore_errors=True)
    return seg_mp4, fase_fin


segmentos, fase = [], 0.0
for i, n in enumerate(a.escenas.split(',')):
    seg_mp4, fase = grabar(n.strip(), i + 1, fase)   # cada escena empieza en el ángulo en que terminó la anterior
    segmentos.append(seg_mp4)
if a.vista: sys.exit(f'Imágenes en {RAIZ / "Videos" / "_vista"}')
lista = trabajo / 'lista.txt'
lista.write_text(''.join(f"file '{s.as_posix()}'\n" for s in segmentos), encoding='utf-8')
subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lista), '-c', 'copy', '-movflags', '+faststart', str(salida)], check=True)
shutil.rmtree(trabajo, ignore_errors=True)
print(f'{salida}  ({salida.stat().st_size / 1048576:.1f} MB, {len(segmentos)} escenas)')
