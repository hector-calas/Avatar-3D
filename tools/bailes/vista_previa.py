"""Vista previa de los pasos de baile: una escena con un avatar por paso (cada uno en su postura) y una captura por baile, para revisar los ángulos.
Necesita el build de un solo archivo (`$env:SINGLE=1; npm run build`) y playwright.
Uso:  python tools/bailes/vista_previa.py <carpeta de salida> [Baile ...]      (sin nombres, todos)
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
RAIZ = pathlib.Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.stdout.reconfigure(encoding='utf-8')
from bailes import BAILES

LARGAS = {'arR': 'poseArmRaiseR', 'arL': 'poseArmRaiseL', 'afR': 'poseArmFwdR', 'afL': 'poseArmFwdL', 'eR': 'poseElbowR', 'eL': 'poseElbowL',
          'lfR': 'poseLegFwdR', 'lfL': 'poseLegFwdL', 'abdR': 'poseLegAbdR', 'abdL': 'poseLegAbdL', 'kR': 'poseKneeR', 'kL': 'poseKneeL',
          'twR': 'poseArmTwistR', 'twL': 'poseArmTwistL', 'hrR': 'poseLegTwistR', 'hrL': 'poseLegTwistL', 'tb': 'poseTorsoBend', 'tl': 'poseTorsoLean',
          'tt': 'poseTorsoTwist', 'hy': 'poseHipYaw', 'hh': 'poseHeadTurn', 'hp': 'poseHeadNod', 'hl': 'poseHeadTilt', 'sp': 'poseSpeed', 'yaw': 'poseBodyYaw'}
VESTIDO = dict(topWear='tshirt', bottomWear='shorts', shoes='sneakers', beltOn=False, clothColor='#3a7bd5', pantsColor='#222831', shoeColor='#e9e9ee')


def escena(pasos):
    base = json.loads((RAIZ / 'Avatars' / 'V2.json').read_text(encoding='utf8'))
    est = json.loads((RAIZ / 'Escena' / 'Estilizados' / 'estudio_fotografico.json').read_text(encoding='utf8'))
    n = len(pasos); sep = 5.2
    avs = []
    for i, (nombre, _ms, pose) in enumerate(pasos):
        a = {**base, **VESTIDO, 'name': nombre[:20], 'avatarX': round((i - (n - 1) / 2) * sep, 2), 'avatarY': 0, 'avatarYaw': 0}
        a.update({LARGAS[k]: v for k, v in pose.items() if k in LARGAS})
        avs.append(a)
    est['objects'] = []; est['avatars'] = avs
    est['camera'] = {'shots': [{'id': 's1', 'name': 'Vista', 'pos': [0, -34, 5.5], 'target': [0, 0, 3.2], 'fov': 40}, {'id': 's2', 'name': 'Tres cuartos', 'pos': [26, -24, 6.5], 'target': [0, 0, 3.2], 'fov': 40}], 'track': [], 'loop': False, 'move': 0}
    return est


if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    quer = sys.argv[2:] or list(BAILES)
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = b.new_context(locale='es-ES', viewport={'width': 1500, 'height': 700}); ctx.add_init_script("sessionStorage.setItem('avatar3d.session','admin')")
        for clave in quer:
            nombre, _b, pasos = BAILES[clave]
            unicos = []
            for pa in pasos:
                if all(pa[2] != u[2] for u in unicos): unicos.append(pa)
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
            f = out / f'{clave}_escena.json'; f.write_text(json.dumps(escena(unicos[:6])), encoding='utf-8')
            pg.goto((RAIZ / 'dist' / 'index.html').as_uri()); pg.wait_for_timeout(2200)
            pg.get_by_role('button', name='☰ Archivo').click(); pg.wait_for_timeout(300)
            pg.locator('.file-group', has_text='Escena (piso').locator('input[type=file]').set_input_files(str(f)); pg.wait_for_timeout(900); pg.keyboard.press('Escape')
            pg.get_by_role('tab', name='Cámara').click(); pg.wait_for_timeout(300)
            pg.locator('.section-head', has_text='Encuadres').click(); pg.wait_for_timeout(300)
            for vista, suf in (('Vista', ''), ('Tres cuartos', '_3c')):
                pg.locator('.sidebar-right').get_by_text(vista, exact=True).first.click(); pg.wait_for_timeout(3000 if not suf else 800)
                pg.screenshot(path=str(out / f'{clave}{suf}.png'), clip={'x': 324, 'y': 80, 'width': 852, 'height': 470})
            print(f'{nombre}: {len(unicos[:6])} posturas distintas → {clave}.png y {clave}_3c.png'); pg.close()
    print('\n'.join(errs[:5]) or 'sin errores')
