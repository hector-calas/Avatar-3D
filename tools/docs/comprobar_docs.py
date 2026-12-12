"""Comprueba que la documentación cubre toda la aplicación y genera docs/FEATURES.md (la matriz de trazabilidad).

Uso:  python tools/docs/comprobar_docs.py            # comprueba y muestra el informe (código de salida 1 si falta algo)
      python tools/docs/comprobar_docs.py --escribir # además reescribe docs/FEATURES.md

Qué comprueba:
  1. Cada pestaña de App.jsx tiene su spec, que declara «Pestaña `id`» en la cabecera y tiene una sección «Interfaz».
  2. Cada sección (`<Section title="…">`) de los paneles de esa pestaña aparece en la sección «Interfaz» de su spec.
  3. Cada módulo de src/ (js y jsx) se cita en algún documento.
  4. Los enlaces entre documentos .md no están rotos.
"""
import re, sys, unicodedata, pathlib

R = pathlib.Path(__file__).resolve().parents[2]
DOCS = R / 'docs'
# pestaña → (spec, paneles que dibujan sus secciones)
TABS = {
    'avatars':   ('izquierda/elenco/avatares.md', ['AvatarsTab.jsx', 'PositionPanel.jsx']),
    'rostro':    ('izquierda/avatar/rostro.md', ['FaceTab.jsx']),
    'body2':     ('izquierda/avatar/cuerpo.md', ['BodyTab.jsx']),
    'clothes':   ('izquierda/avatar/ropa.md', ['ClothesTab.jsx']),
    'emociones': ('izquierda/avatar/emociones.md', ['EmotionsPanel.jsx']),
    'posturas':  ('izquierda/avatar/posturas.md', ['PosturesPanel.jsx']),
    'settings':  ('izquierda/ajustes/ajustes.md', ['SettingsTab.jsx']),
    'scene':     ('derecha/mundo/entorno.md', ['SceneTab.jsx']),
    'objects':   ('derecha/mundo/objetos.md', ['ObjectsTab.jsx', 'BuildLogSection.jsx']),
    'camera':    ('derecha/mundo/camara.md', ['CameraTab.jsx']),
    'acciones':  ('derecha/produccion/acciones.md', ['ActionsPanel.jsx']),
    'secuencias': ('derecha/produccion/secuencias.md', ['SequencePanel.jsx']),
    'script':    ('derecha/produccion/guion.md', ['ScriptTab.jsx']),
    'market':    ('derecha/mercado/mercado.md', ['MarketTab.jsx']),
}
# secciones que solo existen en ciertas condiciones o son de un componente compartido (no hace falta citarlas)
IGNORAR = {'Guardar / cargar postura'}  # (se cita igualmente; lista de excepciones vacía a propósito)
IGNORAR = set()

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9 ]+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()

def read(p): return pathlib.Path(p).read_text(encoding='utf-8')

app = read(R / 'src' / 'App.jsx')
labels = {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(r"\['(\w+)', '([^']+)', '(\w+)'\]", app)}
side = {}
for name, key in (('LEFT_TABS', 'izquierda'), ('RIGHT_TABS', 'derecha')):
    blk = app[app.index('const ' + name):]
    blk = blk[:blk.index('\n]\n')]
    for i in re.findall(r"\['(\w+)', '[^']+', '\w+'\]", blk): side[i] = key

problemas = []
filas = []
for tid, (spec, paneles) in TABS.items():
    if tid not in labels: problemas.append(f'La pestaña `{tid}` no está en App.jsx'); continue
    p = DOCS / spec
    if not p.exists(): problemas.append(f'Falta la spec de la pestaña {labels[tid][0]}: docs/{spec}'); continue
    txt = read(p)
    cab = txt[:1500]
    if f'`{tid}`' not in cab or 'Pestaña' not in cab:
        problemas.append(f'{spec}: la cabecera no declara «Pestaña `{tid}`»')
    m = re.search(r'^## \d*\.? ?Interfaz[^\n]*\n(.*?)(?=^## |\Z)', txt, re.S | re.M)
    zona = norm(m.group(1)) if m else ''
    if not m: problemas.append(f'{spec}: falta la sección «Interfaz»')
    titulos = []
    for pn in paneles:
        src = read(R / 'src' / 'panels' / pn)
        for t in re.findall(r'<Section title="([^"]+)"', src):
            if t not in titulos: titulos.append(t)
    faltan = [t for t in titulos if t not in IGNORAR and norm(t) not in zona]
    for t in faltan: problemas.append(f'{spec}: la sección «{t}» no está en su «Interfaz»')
    est = re.search(r'^> \*\*Estado.*$', txt, re.M)
    estado = 'sin estado'
    if est:
        t = re.sub(r'[*`]', '', est.group(0)[2:])
        t = re.sub(r'^Estado[^:]*:\s*', '', t)
        estado = re.split(r'\.\s', t)[0].strip(' .')
    filas.append((tid, labels[tid][0], side[tid], spec, titulos, estado))

# módulos de src citados
todo = '\n'.join(read(p) for p in DOCS.rglob('*.md') if 'SSH' not in p.parts) + '\n' + read(R / 'README.md')
sin_doc = []
for f in sorted((R / 'src').rglob('*')):
    if f.suffix in ('.js', '.jsx') and f.name not in ('main.jsx',):
        nombre = f.name if f.parent.name in ('src', 'panels', 'ui', 'state', 'objectTypes') else f.name
        if nombre not in todo and f.stem not in todo: sin_doc.append(f.relative_to(R / 'src').as_posix())
# módulos antiguos que no se importan a propósito
sin_doc = [x for x in sin_doc if x not in ('Body.jsx', 'Body1.jsx')]
for x in sin_doc: problemas.append(f'Módulo sin citar en ningún documento: src/{x}')

# enlaces
rotos = []
for p in list(DOCS.rglob('*.md')) + [R / 'README.md']:
    if 'SSH' in p.parts: continue
    for m in re.finditer(r'\]\(([^)#\s]+)(#[^)]*)?\)', read(p)):
        t = m.group(1)
        if t.startswith(('http', 'mailto')) or not t.endswith('.md'): continue   # solo enlaces a documentos (evita falsos positivos como `HAIRLINE[estilo](f)`)
        if not (p.parent / t).resolve().exists(): rotos.append(f'{p.relative_to(R).as_posix()} → {t}')
pass
for r in rotos: problemas.append('Enlace roto: ' + r)

if '--escribir' in sys.argv:
    out = ['# Matriz de funcionalidades (trazabilidad)', '',
           '> **Generado** por `tools/docs/comprobar_docs.py --escribir`; no se edita a mano. Cada pestaña de la interfaz tiene una spec, y cada sección de la pestaña aparece en la «Interfaz» de esa spec. Lo que no es una pestaña (menú Archivo, lienzo, despliegue…) está en [transversal/](transversal/) y en el [índice](README.md).', '',
           'Si añades una pestaña, una sección o un módulo y no lo documentas, el comprobador lo dice. Ejecútalo antes de cerrar una tarea: `python tools/docs/comprobar_docs.py`.', '']
    for lado, titulo in (('izquierda', 'Barra izquierda (los personajes)'), ('derecha', 'Barra derecha (todo lo demás)')):
        out += [f'## {titulo}', '', '| Pestaña | Secciones | Spec | Estado |', '|---|---|---|---|']
        for tid, label, sd, spec, titulos, estado in filas:
            if sd != lado: continue
            out.append(f'| **{label}** (`{tid}`) | {" · ".join(titulos)} | [{spec}]({spec}) | {estado[:70]} |')
        out.append('')
    out += ['## Módulos de `src/` y dónde se documentan', '', '| Módulo | Documentos que lo citan |', '|---|---|']
    docs_txt = {p.relative_to(DOCS).as_posix(): read(p) for p in DOCS.rglob('*.md') if 'SSH' not in p.parts and p.name != 'FEATURES.md'}
    for f in sorted((R / 'src').rglob('*')):
        if f.suffix in ('.js', '.jsx'):
            citas = [k for k, v in docs_txt.items() if f.name in v or (f.stem in v and len(f.stem) > 5)]
            if citas: out.append(f'| `{f.relative_to(R / "src").as_posix()}` | ' + ', '.join(f'[{c}]({c})' for c in citas[:4]) + (' …' if len(citas) > 4 else '') + ' |')
            else: out.append(f'| `{f.relative_to(R / "src").as_posix()}` | **sin documentar** |')
    (DOCS / 'FEATURES.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
    print('escrito docs/FEATURES.md')

print(f'pestañas con spec: {len(filas)}/{len(TABS)}')
if problemas:
    print(f'{len(problemas)} problemas:'); [print(' -', x) for x in problemas]
    sys.exit(1)
print('documentación completa')
