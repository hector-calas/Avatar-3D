"""Aplica un archivo de traducciones a src/locales/<idioma>.json.

Uso:  python tools/idiomas/aplicar.py claves.json traducciones.txt en fr
  claves.json        lista de textos en español, en el orden de la numeración de traducciones.txt
  traducciones.txt   una línea por texto:  N‖traducción-idioma1‖traducción-idioma2…   (los saltos de línea se escriben « ⏎ »)
  en fr …            los idiomas, en el mismo orden que las columnas
Comprueba que cada traducción conserve los mismos marcadores {nombre} y respeta los espacios del principio y del final del original.
Lo que no tiene línea se queda sin traducir (se verá en español). Se pueden aplicar varias tandas seguidas.
"""
import json, re, sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')
claves = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
lineas = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8').splitlines()
langs = sys.argv[3:]
LOC = pathlib.Path(__file__).resolve().parents[2] / 'src' / 'locales'
marc = lambda s: sorted(re.findall(r'\{(\w+)\}', s))
packs = {}
for l in langs:
    f = LOC / f'{l}.json'; packs[l] = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {'_meta': {'code': l, 'name': l, 'short': l.upper(), 'dir': 'ltr', 'status': 'draft', 'translator': ''}}
bien = mal = 0
for ln in lineas:
    if not ln.strip(): continue
    partes = ln.split('‖')
    try: n = int(partes[0])
    except ValueError: print('línea sin número:', ln[:60]); continue
    if n >= len(claves): print('número fuera de rango:', n); continue
    es = claves[n]; ini = es[:len(es) - len(es.lstrip())]; fin = es[len(es.rstrip()):]
    for i, l in enumerate(langs):
        if i + 1 >= len(partes): continue
        tr = partes[i + 1].strip().replace(' ⏎ ', '\n').replace('⏎', '\n')
        if marc(tr) != marc(es): print(f'¡marcadores distintos! [{l}] {n}: {es[:50]!r} → {tr[:50]!r}'); mal += 1; continue
        packs[l][es] = ini + tr + fin; bien += 1
for l, p in packs.items():
    meta = p.pop('_meta'); out = {'_meta': meta}; out.update(dict(sorted(p.items(), key=lambda kv: kv[0].lower())))
    (LOC / f'{l}.json').write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'{bien} traducciones aplicadas, {mal} rechazadas')
