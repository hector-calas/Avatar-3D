"""Graba una toma de la aplicación a vídeo, fotograma a fotograma (exacto, sin saltos).

Uso:
  python tools/grabar_toma.py Escena/spot.json --segundos 50 --salida Videos/spot.mp4
  python tools/grabar_toma.py Escena/escena4_kata.json --accion escena --segundos 22

Qué hace: abre dist/index.html (compila antes con `npx cross-env SINGLE=1 vite build`) en un navegador
sin pantalla con un RELOJ FALSO, carga la escena, lanza la acción (el guion o «Reproducir escena»),
pliega las barras y oculta las ayudas de edición, y avanza el reloj 1/fps de segundo cada vez, sacando
una imagen del lienzo por fotograma. Después monta los fotogramas con ffmpeg. Como el tiempo lo controla
el script, el vídeo sale fluido aunque el equipo dibuje lento (en un equipo sin tarjeta gráfica tarda
unos 0,25 s por fotograma). Requiere: pip install playwright pillow; python -m playwright install chromium;
y ffmpeg en el PATH (o en C:\ffmpeg\bin).
"""
import argparse, base64, pathlib, shutil, subprocess, sys, time
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('escena', help='archivo de escena (.json)')
ap.add_argument('--accion', choices=['guion', 'escena'], default='guion', help='guion: «Reproducir guion»; escena: «Reproducir escena» (secuencias + cámara)')
ap.add_argument('--segundos', type=float, required=True, help='duración de la toma')
ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--ancho', type=int, default=1280)
ap.add_argument('--alto', type=int, default=720)
ap.add_argument('--salida', default='Videos/toma.mp4')
ap.add_argument('--crf', type=int, default=18, help='calidad de x264 (menos = mejor y más grande)')
ap.add_argument('--fotogramas', default=None, help='carpeta de fotogramas (por defecto temporal; se borra al acabar salvo --conservar)')
ap.add_argument('--conservar', action='store_true', help='no borrar los fotogramas')
a = ap.parse_args()

escena = pathlib.Path(a.escena).resolve()
salida = pathlib.Path(a.salida).resolve(); salida.parent.mkdir(parents=True, exist_ok=True)
carpeta = pathlib.Path(a.fotogramas).resolve() if a.fotogramas else RAIZ / 'Videos' / '_fotogramas'
shutil.rmtree(carpeta, ignore_errors=True); carpeta.mkdir(parents=True)
ffmpeg = shutil.which('ffmpeg') or ('C:/ffmpeg/bin/ffmpeg.exe' if pathlib.Path('C:/ffmpeg/bin/ffmpeg.exe').exists() else None)
if not ffmpeg: sys.exit('No encuentro ffmpeg (ponlo en el PATH).')
n = round(a.segundos * a.fps)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(locale='es-ES', viewport={'width': a.ancho, 'height': a.alto}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.clock.install(time=0)                                   # reloj falso (de momento corre solo, para cargar)
    pg.add_init_script("sessionStorage.setItem('avatar3d.session', 'admin')")    # entra en modo administrador (si no, sale la página de inicio)
    pg.goto((RAIZ / 'dist' / 'index.html').as_uri()); pg.wait_for_timeout(2000)
    pg.get_by_role('tab', name='Entorno').click(); pg.locator('.section-head', has_text='Guardar').first.click()
    pg.locator('input[type=file]').first.set_input_files(str(escena)); pg.wait_for_timeout(4500)
    # sin ayudas de edición (ejes y aro) en el vídeo
    pg.get_by_role('tab', name='Cámara').click()
    pg.locator('aside.sidebar-right .section-head').nth(1).click()
    pg.get_by_label('Mostrar ayudas de edición').uncheck()
    if a.accion == 'guion':
        pg.get_by_role('tab', name='Guion').click()
        pg.locator('aside.sidebar-right .section-head', has_text='Guion').first.click()
        boton = 'Reproducir guion'
    else:
        pg.get_by_role('tab', name='Cámara').click()
        pg.locator('aside.sidebar-right .section-head', has_text='Escena completa').first.click()
        boton = 'Reproducir escena'
    ahora = pg.evaluate('Date.now()'); pg.clock.pause_at(ahora + 50); pg.wait_for_timeout(300)   # a partir de aquí el tiempo solo avanza con run_for
    pg.get_by_role('button', name=boton).click()
    pg.add_style_tag(content='.sidebar { display: none !important }')   # oculta las barras (con los iconos): el lienzo ocupa la ventana
    pg.wait_for_timeout(300); pg.clock.run_for(300)
    print('lienzo:', pg.evaluate('() => { const c = document.querySelector("canvas"); return [c.width, c.height] }'), flush=True)
    t0 = time.time(); previo = 0
    for i in range(n):
        t = round((i + 1) * 1000 / a.fps); pg.clock.run_for(t - previo); previo = t
        datos = pg.evaluate("() => document.querySelector('canvas').toDataURL('image/jpeg', 0.93)")
        (carpeta / f'{i:05d}.jpg').write_bytes(base64.b64decode(datos.split(',')[1]))
        if i % 60 == 0: print(f'fotograma {i}/{n}  ({time.time() - t0:.0f} s)', flush=True)
    b.close()

if errs: print('errores de la página:', errs[:5])
subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', str(carpeta / '%05d.jpg'),
                '-c:v', 'libx264', '-preset', 'slow', '-crf', str(a.crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(salida)], check=True)
if not a.conservar and not a.fotogramas: shutil.rmtree(carpeta, ignore_errors=True)
print(f'{salida}  ({salida.stat().st_size / 1048576:.1f} MB, {n} fotogramas, {a.segundos:.0f} s)')
