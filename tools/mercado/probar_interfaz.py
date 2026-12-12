"""Recorrido de la interfaz del mercado (M1) con Playwright contra el servidor y Vite en marcha.

Requisitos: servidor en :8000 con la base de pruebas (AVATAR3D_BD, con el catálogo importado: `python -m backend.catalogo importar`) y `npx vite --port 5173`.
Crea dos cuentas de prueba (las borra al final), obtiene una pieza en la pestaña Mercado y comprueba que aparece en «Mi colección» de Objetos solo para su dueño.
    python tools/mercado/probar_interfaz.py [--capturas carpeta]
"""
import argparse, os, re, secrets, sys
import psycopg
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
ap = argparse.ArgumentParser(); ap.add_argument('--capturas', default=None); a = ap.parse_args()
BD = os.environ.get('AVATAR3D_BD', 'postgresql://avatar3d:prueba@127.0.0.1:55432/avatar3d')
URL = 'http://127.0.0.1:5173/'
suf = secrets.token_hex(3)
fallos = []
def ok(c, m):
    print(('  ok  ' if c else '  FALLO  ') + m)
    if not c: fallos.append(m)

def cuenta(p, nombre):
    """Registra una cuenta por la API, confirma el correo directamente en la base y deja la cookie en el contexto."""
    r = p.request.post(URL + 'api/cuentas/registro', data={'nombre': nombre, 'correo': f'{nombre}@ejemplo.com', 'clave': 'clave-larga-1', 'acepto': True})
    assert r.status == 201, r.text()
    with psycopg.connect(BD) as c:
        c.execute('UPDATE cuentas SET correo_verificado = TRUE WHERE nombre = %s', (nombre,)); c.execute("DELETE FROM ritmo")

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctxs = []
    try:
        res = {}
        for quien in ('uno', 'dos'):
            ctx = b.new_context(locale='es-ES', viewport={'width': 1500, 'height': 900}); ctxs.append(ctx)
            cuenta(ctx, f'u{quien}{suf}')
            res[quien] = ctx
        pg = res['uno'].new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(2500)
        if pg.get_by_role('tab', name='Mercado').count() == 0:
            # la página de inicio: entrar a la aplicación
            for txt in ('Entrar a la aplicación', 'Abrir la aplicación', 'Entrar'):
                if pg.get_by_role('button', name=txt).count(): pg.get_by_role('button', name=txt).first.click(); pg.wait_for_timeout(2000); break
        ok(pg.get_by_role('tab', name='Mercado').count() == 1, 'hay una pestaña Mercado en la barra derecha')
        pg.get_by_role('tab', name='Mercado').click()
        pg.get_by_role('button', name='Piezas').click(); pg.wait_for_timeout(1000)
        nombre = 'Galeón español'
        ok(pg.get_by_role('button', name=nombre).count() == 1, f'el catálogo de piezas lista «{nombre}»')
        if a.capturas: pg.screenshot(path=os.path.join(a.capturas, 'mercado_piezas.png'))
        tarjeta = pg.locator('.market-card', has=pg.get_by_role('button', name=nombre))
        tarjeta.get_by_role('button', name='Obtener').click(); pg.wait_for_timeout(1000)
        ok(tarjeta.get_by_text('✓ Lo tienes').count() == 1, 'tras «Obtener» la tarjeta dice «Lo tienes»')
        ok(pg.get_by_text('Obtenido «Galeón español»').count() == 1, 'sale el aviso de obtenido')
        pg.get_by_role('tab', name='Objetos').click(); pg.wait_for_timeout(500)
        pg.get_by_role('button', name=re.compile(r'^Piezas')).click(); pg.wait_for_timeout(500)
        col = pg.get_by_role('button', name='☁ Mi colección', exact=False)
        ok(col.count() >= 1, 'Objetos muestra «Mi colección» con lo obtenido')
        if col.count():
            col.first.click(); pg.wait_for_timeout(300)
            ok(pg.get_by_role('button', name=nombre).count() >= 1, 'y dentro está el galeón')
            if a.capturas: pg.screenshot(path=os.path.join(a.capturas, 'mercado_coleccion.png'))
            n0 = pg.evaluate('() => document.querySelectorAll("canvas").length')
            pg.get_by_role('button', name=nombre).first.click(); pg.wait_for_timeout(2500)
            ok(pg.get_by_text('Galeón', exact=False).count() >= 2, 'al elegirlo, la pieza se carga en la escena')
            if a.capturas: pg.screenshot(path=os.path.join(a.capturas, 'mercado_cargado.png'))
        # guardar lo propio en la cuenta (sin archivos)
        pg.get_by_role('button', name='☁ Guardar pieza en mi cuenta').click(); pg.wait_for_timeout(1200)
        ok(pg.get_by_text('Guardado «Galeón español» en tu cuenta.').count() == 1, 'guardar la pieza la deja en la cuenta (aviso «Guardado…»)')
        ok(pg.get_by_role('button', name=re.compile(r'Mi colección \(2\)')).count() == 1, 'y «Mi colección» pasa a tener 2 (la obtenida y la propia)')
        ok(pg.locator('input[type=file]').count() == 0, 'Objetos no tiene ningún selector de archivos')
        pg.get_by_role('button', name='☰ Archivo').click(); pg.wait_for_timeout(300)
        ok(pg.locator('input[type=file]').count() == 0, 'el menú Archivo tampoco')
        ok(pg.get_by_role('button', name='☁ Guardar en mi cuenta').count() >= 1, 'y ofrece guardar en la cuenta')
        if a.capturas: pg.screenshot(path=os.path.join(a.capturas, 'archivo_menu.png'))
        pg.keyboard.press('Escape')
        ok(not errs, f'sin errores de consola ({errs[:2]})')
        # el otro jugador no ve esa pieza en su colección
        p2 = res['dos'].new_page(); p2.goto(URL); p2.wait_for_timeout(2500)
        p2.get_by_role('tab', name='Objetos').click(); p2.wait_for_timeout(500)
        p2.get_by_role('button', name=re.compile(r'^Piezas')).click(); p2.wait_for_timeout(500)
        c2 = p2.get_by_role('button', name='☁ Mi colección', exact=False)
        if c2.count():
            c2.first.click(); p2.wait_for_timeout(300)
            ok(p2.get_by_role('button', name=nombre).count() == 0, 'el otro jugador no tiene el galeón en su colección (ni el propio del primero)')
        else:
            ok(False, 'el otro jugador ve su propia «Mi colección» (vacía)')
    finally:
        for c in ctxs: c.close()
        b.close()
        with psycopg.connect(BD) as c:
            c.execute("DELETE FROM ejemplares WHERE propietario IN (SELECT lower(codigo) FROM cuentas WHERE nombre ~ %s)", (f'^u(uno|dos){suf}$',))
            c.execute("DELETE FROM cuentas WHERE nombre ~ %s", (f'^u(uno|dos){suf}$',))
print('\nTODO BIEN' if not fallos else f'\n{len(fallos)} FALLOS')
sys.exit(1 if fallos else 0)
