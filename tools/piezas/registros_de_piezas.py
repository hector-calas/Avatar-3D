"""Registros de montaje de las piezas que NO salen de un generador (la iglesia y el templo griego): un registro por pieza con sus objetos
añadidos uno a uno, en el orden del archivo. De paso renombra el templo («Tenplo» → «Templo griego»). Sale en
  Registros/iglesia.json  y  Registros/templo_griego.json
Uso:  python tools/piezas/registros_de_piezas.py
La versión anterior del templo (Piezas/Templo_griego.json, «Mi edificio») no se toca ni se usa.
"""
import json, pathlib, sys
AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / 'tools' / 'escenarios'))
sys.stdout.reconfigure(encoding='utf-8')
from lib import escribir_registro

for archivo, nombre, registro, etapas in (('iglesia.json', 'Iglesia', 'iglesia', {0: 'plataforma y torre', 8: 'nave', 22: 'tejado y remate'}),
                                           ('Templo_griego_1.json', 'Templo griego', 'templo_griego', {0: 'base', 6: 'columnas', 22: 'techo'})):
    ruta = RAIZ / 'Piezas' / archivo
    pieza = json.loads(ruta.read_text(encoding='utf8'))
    if pieza.get('name') != nombre:
        pieza['name'] = nombre
        ruta.write_text(json.dumps(pieza, indent=2, ensure_ascii=False), encoding='utf8')   # sangría de 2, como la que escribe la aplicación (así el diff solo muestra el nombre)
        print(f'{archivo}: renombrada a «{nombre}»')
    escribir_registro(registro, pieza['items'], etapas)
    print(f'Registros/{registro}.json: {len(pieza["items"])} objetos')
