"""Audita la interfaz con el idioma de pruebas `xx` (cada texto traducido sale rodeado de ⟦ ⟧): todo lo que se vea SIN esas marcas es un texto
que se escapó de t() y sigue en español. Recorre las pestañas, abre cada sección y lista lo que queda sin marcar.

Uso:  python tools/idiomas/auditar.py [--url http://127.0.0.1:4173/] [--pestanas "Rostro,Cuerpo"] [--ver]
Hace falta servir la aplicación compilada:  npm run build && npx vite preview --port 4173
"""
import argparse, sys, re
sys.stdout.reconfigure(encoding='utf-8')
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://127.0.0.1:4173/')
ap.add_argument('--pestanas', default='')
ap.add_argument('--lang', default='xx')
ap.add_argument('--ver', action='store_true', help='guarda una captura por pestaña en tools/idiomas/_audit/')
a = ap.parse_args()

JS = r"""
() => {
  const out = []
  const ok = (s) => /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,}/.test(s)
  const w = document.createTreeWalker(document.querySelector('.app') || document.body, NodeFilter.SHOW_TEXT)
  let n
  while ((n = w.nextNode())) {
    const s = n.nodeValue.replace(/\s+/g, ' ').trim()
    if (!s || !ok(s) || s.includes('⟦')) continue
    const p = n.parentElement
    if (!p || ['SCRIPT', 'STYLE', 'OPTION'].includes(p.tagName) && false) continue
    if (p.closest('canvas, textarea, [data-i18n-skip]')) continue
    if (!/^[a-z]+\.[a-z]+$/.test(s) && !/^#[0-9a-f]{3,8}$/i.test(s)) out.push('texto: ' + s.slice(0, 90))
  }
  for (const el of document.querySelectorAll('[title],[aria-label],[placeholder]')) {
    for (const k of ['title', 'aria-label', 'placeholder']) {
      const v = el.getAttribute(k); if (v && ok(v) && !v.includes('⟦')) out.push(k + ': ' + v.slice(0, 90))
    }
  }
  for (const o of document.querySelectorAll('option')) { const v = o.textContent.trim(); if (v && ok(v) && !v.includes('⟦')) out.push('opción: ' + v.slice(0, 90)) }
  return out
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1500, 'height': 900}, locale='es-ES')
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(f"sessionStorage.setItem('avatar3d.session','admin'); localStorage.setItem('avatar3d.lang','{a.lang}')")
    pg.route('**/api/salud', lambda r: r.fulfill(json={'ok': True, 'admin': True, 'version': 't', 'google': False}))
    pg.goto(a.url); pg.wait_for_timeout(3000)
    tabs = pg.get_by_role('tab')
    nombres = [tabs.nth(i).get_attribute('aria-label') for i in range(tabs.count())]
    todos = {}
    try:   # menú Archivo (esquina del lienzo)
        pg.locator('.file-menu .base-btn').first.click(); pg.wait_for_timeout(400)
        todos['Menú Archivo'] = sorted(set(pg.evaluate(JS)))
        pg.locator('.file-menu .base-btn').first.click()
    except Exception as e: print('menú Archivo:', str(e)[:80])
    for nombre in nombres:
        if a.pestanas and not any(x.strip() and x.strip() in (nombre or '') for x in a.pestanas.split(',')): continue
        pg.get_by_role('tab', name=nombre, exact=True).first.click(); pg.wait_for_timeout(500)
        heads = pg.locator('.section-head')
        vistos = set(pg.evaluate(JS))
        for i in range(heads.count()):
            try:
                heads.nth(i).click(); pg.wait_for_timeout(250)
                vistos |= set(pg.evaluate(JS))
            except Exception: pass
        # estados que solo existen con algo en la escena: un objeto, un paso, un evento
        for extra in ('+ Silla', '+ Añadir', '+ Paso', '+ Nuevo', '● Grabar'):
            try:
                c = pg.locator('.chip', has_text=re.compile(r'^\s*⟦?' + re.escape(extra)))
                if c.count(): c.first.click(); pg.wait_for_timeout(300); vistos |= set(pg.evaluate(JS))
            except Exception: pass
        if a.ver:
            import os; os.makedirs('tools/idiomas/_audit', exist_ok=True)
            pg.screenshot(path=f'tools/idiomas/_audit/{re.sub(r"[^A-Za-z0-9]+", "_", nombre)}.png')
        todos[nombre] = sorted(vistos)
    for n, l in todos.items():
        print(f'\n== {n}: {len(l)} sin traducir')
        for x in l: print('   ', x)
    print('\nerrores de la página:', errs)
    b.close()
