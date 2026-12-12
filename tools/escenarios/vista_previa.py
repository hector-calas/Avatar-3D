"""Hoja de contactos de escenas: carga cada .json en la aplicación (dist/index.html) y saca unos planos.

Uso:  python tools/escenarios/vista_previa.py Interiores            # una carpeta de Escena/
      python tools/escenarios/vista_previa.py Naturaleza/bosque.json Naturaleza/pradera.json
      opciones: --tomas "Avatares,General"   --salida carpeta   --columnas 2
Cada escena sale como una fila de planos con su nombre; el resultado es una imagen por tanda. Hace falta
haber compilado la aplicación (npx cross-env SINGLE=1 vite build) y tener playwright y pillow.
"""
import argparse, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

RAIZ = pathlib.Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser()
ap.add_argument('objetivos', nargs='+', help='carpetas de Escena/ o archivos .json (relativos a Escena/)')
ap.add_argument('--tomas', default='Avatares,General')
ap.add_argument('--salida', default=str(RAIZ / 'tools' / 'escenarios' / '_vistas'))
ap.add_argument('--espera', type=int, default=2300, help='ms tras elegir un plano (sube si la cámara no llega)')
ap.add_argument('--por-hoja', type=int, default=6)
a = ap.parse_args()
tomas = [t.strip() for t in a.tomas.split(',')]
archivos = []
for o in a.objetivos:
    p = RAIZ / 'Escena' / o
    archivos += sorted(p.glob('*.json')) if p.is_dir() else [p]
salida = pathlib.Path(a.salida); salida.mkdir(parents=True, exist_ok=True)
TW, TH = 460, 430
filas = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(locale='es-ES', viewport={'width': 1500, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.add_init_script("sessionStorage.setItem('avatar3d.session', 'admin')")    # entra en modo administrador (si no, sale la página de inicio)
    pg.goto((RAIZ / 'dist' / 'index.html').as_uri()); pg.wait_for_timeout(1500)
    for f in archivos:
        pg.get_by_role('tab', name='Entorno').click()
        h = pg.locator('.section-head', has_text='Guardar').first
        if '▸' in h.inner_text(): h.click()
        pg.locator('input[type=file]').first.set_input_files(str(f)); pg.wait_for_timeout(3000)
        pg.get_by_role('tab', name='Cámara').click()
        h = pg.locator('aside.sidebar-right .section-head').nth(0)
        if '▸' in h.inner_text(): h.click()
        fila = []
        for t in tomas:
            chip = pg.locator('aside.sidebar-right .section-body .chip', has_text=t)
            if not chip.count(): continue
            chip.first.click(); pg.wait_for_timeout(a.espera)
            img = salida / f'{f.stem}_{t}.png'; pg.locator('canvas').first.screenshot(path=str(img)); fila.append(Image.open(img).convert('RGB'))
        filas.append((f"{f.parent.name}/{f.stem}", fila)); print('visto', f.parent.name, f.stem, flush=True)
    b.close()
if errs: print('errores de la página:', errs[:5])
for i in range(0, len(filas), a.por_hoja):
    grupo = filas[i:i + a.por_hoja]
    W = Image.new('RGB', (TW * len(tomas), (TH + 22) * len(grupo)), '#111')
    d = ImageDraw.Draw(W)
    for r, (nombre, fila) in enumerate(grupo):
        d.text((6, r * (TH + 22) + 4), nombre, fill='#fff')
        for c, im in enumerate(fila): W.paste(im.resize((TW, TH)), (TW * c, r * (TH + 22) + 22))
    out = salida / f'hoja_{i // a.por_hoja + 1}.png'; W.save(out); print('hoja:', out)
