"""Genera deploy/assets/og.png (1200×630): captura de la página de inicio para la vista previa al compartir el enlace.
Uso:  SINGLE=1 npx vite build   y luego   python tools/home/imagen_para_compartir.py"""
import pathlib, sys
from playwright.sync_api import sync_playwright
RAIZ = pathlib.Path(__file__).resolve().parents[2]
URL = (RAIZ / 'dist' / 'index.html').as_uri()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(locale='es-ES', viewport={'width': 1200, 'height': 630})
    pg.goto(URL); pg.wait_for_timeout(9000)
    out = RAIZ / 'deploy' / 'assets' / 'og.png'
    pg.add_style_tag(content='.home-btn.ghost { display: none !important }')   # el modo administrador solo existe en local
    pg.screenshot(path=str(out)); b.close()
print('escrito', out)
