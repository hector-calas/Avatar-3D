"""Biblioteca para generar escenas de la aplicación (ver docs/derecha/mundo/escenarios_listos.md).

Una escena se escribe en Python con un objeto `Escena`: piso, cielo o sala, luz, objetos y cámaras.
La biblioteca resuelve los puntos de partida por nombre con catalogos.json (que sale de la aplicación:
`node tools/escenarios/exportar_catalogos.mjs`), AVISA si algún parámetro se sale de rango (la aplicación
lo recortaría en silencio) y COMPRUEBA EL ESPACIO CENTRAL LIBRE: ningún objeto (que llegue al suelo; lo que está
a 8 o más de altura queda sobre las cabezas) puede estar a menos de LIBRE de distancia del origen, que es donde aparecen los avatares (un círculo de 6 avatares tiene unos
8 de radio), salvo los marcados con centro_ok=True (tarimas y rings donde los avatares van encima).
"""
import json, math, pathlib, random

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CAT = json.loads((pathlib.Path(__file__).with_name('catalogos.json')).read_text(encoding='utf8'))
LIBRE = 9.0          # radio del espacio central libre
MAX_OBJETOS = 100    # tope de objetos por escena (la aplicación descarta los que sobren)


def mirar(x, y, hacia=(0, 0)):
    """Giro (grados) para que un objeto situado en (x, y) mire hacia un punto (por defecto, el origen)."""
    return round(math.degrees(math.atan2(hacia[0] - x, -(hacia[1] - y))), 1)


def mirar_a(x, y, hx, hy):
    return mirar(x, y, (hx, hy))


def _rect(tipo, p, esc):
    """(ancho_x, ancho_z) del rectángulo que ocupa un objeto en planta, o None si es redondo."""
    g = lambda k: p.get(k, CAT['objetos'][tipo]['params'][k]['def'])
    if tipo == 'platform': return (g('length') * esc, g('width') * esc)
    if tipo == 'block':
        if g('shape') in ('box', 'wedge'): return (g('sx') * esc, g('sz') * esc)
        return None
    if tipo == 'wall': return (g('length') * esc, g('thick') * esc)
    if tipo == 'fence': return (g('length') * esc, 0.5 * esc)
    if tipo == 'table': return (g('length') * esc, g('width') * esc)
    if tipo == 'bench': return (g('length') * esc, g('depth') * esc)
    if tipo == 'sofa': return ((g('seats') * 2.2 + (1.0 if g('arms') else 0)) * esc, 2.4 * esc)
    if tipo == 'bed': return (g('width') * esc, g('length') * esc)
    if tipo == 'shelf': return (g('width') * esc, g('depth') * esc)
    if tipo == 'stairs': return (g('width') * esc, g('steps') * g('run') * esc)
    if tipo == 'tv': return ((g('width') + 0.3) * esc, 1.0 * esc)
    if tipo == 'computer': return (g('width') * esc, g('width') * 0.7 * esc)
    if tipo == 'chair': return (g('width') * esc, g('width') * esc)
    if tipo == 'log': return ((g('length') if g('pose') == 'lying' else 2 * g('radius')) * esc, 2 * g('radius') * esc)
    return None


def _radio(tipo, p, esc):
    g = lambda k: p.get(k, CAT['objetos'][tipo]['params'].get(k, {}).get('def'))
    if tipo == 'block': return max(g('sx'), g('sz')) / 2 * esc
    if tipo in ('tree',): return g('crown') * 1.05 * esc
    if tipo == 'pine': return g('width') * esc
    if tipo == 'bush': return g('width') / 2 * esc
    if tipo == 'rock': return g('size') * 0.6 * esc
    if tipo == 'column': return g('radius') * 1.5 * esc
    if tipo == 'flower': return 0.4 * esc
    if tipo == 'lamp': return max(0.6, g('shadeW') * 0.5) * esc
    if tipo == 'radio': return g('width') * 0.5 * esc
    if tipo == 'makiwara': return 1.4 * esc
    if tipo == 'bag': return ((g('radius') * 2 + 3) / 2 + 0.3 if g('mount') == 'hung' else g('radius') * 1.6) * esc
    if tipo in ('dog', 'cat', 'bird', 'rabbit', 'horse', 'turtle'): return (g('size') or 1) * (2.6 if tipo == 'horse' else 1.2) * esc
    return 1.0 * esc


def _dist_rect(x, y, yaw, L, W):
    """Distancia del origen a un rectángulo L×W centrado en (x, y) y girado `yaw` grados (convención de la aplicación)."""
    th = math.radians(yaw)
    dx, dy = -x, -y
    u = dx * math.cos(th) + dy * math.sin(th)
    w = dx * math.sin(th) - dy * math.cos(th)
    return math.hypot(max(abs(u) - L / 2, 0), max(abs(w) - W / 2, 0))


def ajustar_al_piso(d, margen=1.0):
    """Que ningún objeto de la escena `d` (un dict de archivo de escena) tenga su centro fuera del piso: lo que está fuera cae al vacío
    (gravedad de los objetos, docs/derecha/mundo/objetos.md). 1) Si el piso es menor que 40 (el máximo de la aplicación) se agranda lo
    justo. 2) Si aun así algo queda fuera, se comprime solo la corona exterior (a partir del 75 % del radio útil), conservando el orden y
    los apilados (misma x, y → misma posición nueva). 3) Pisos pequeños (radio ≤ 16: plataformas en el vacío) no se tocan: lo de fuera se
    marca `fixed` (objetos que flotan a propósito). Cambia `d` en sitio y devuelve la lista de lo hecho (vacía si no hizo nada)."""
    fl = d.get('floor') or {}; pr = fl.setdefault('params', {}) if fl else {}
    objs = d.get('objects') or []
    if not objs or not fl: return []
    size = min(40, max(8, pr.get('size', 25))); cuadrado = pr.get('shape', 'disc') == 'square'
    dist = lambda o: max(abs(o['x']), abs(o['y'])) if cuadrado else math.hypot(o['x'], o['y'])
    dmax = max(dist(o) for o in objs); hecho = []
    if dmax <= size: return hecho     # nada estrictamente fuera del piso
    if size <= 16:
        fuera = [o for o in objs if dist(o) > size]
        for o in fuera: o['fixed'] = True
        return [f'{len(fuera)} objeto(s) fuera del piso pequeño, marcados «Fijo» (flotan a propósito)']
    if size < 40:
        nuevo = min(40, math.ceil(dmax + margen)); pr['size'] = nuevo; hecho.append(f'piso {size} → {nuevo}'); size = nuevo
    limite = size - margen
    if dmax > limite:
        r0 = limite * 0.75; k = (limite - r0) / (dmax - r0); n = 0
        for o in objs:
            r = dist(o)
            if r <= r0: continue
            f = (r0 + (r - r0) * k) / r; o['x'] = round(o['x'] * f, 2); o['y'] = round(o['y'] * f, 2); n += 1
        hecho.append(f'{n} objeto(s) de la corona exterior acercados (de {dmax:.0f} a {limite:.0f})')
    return hecho


class Escena:
    def __init__(self, nombre, carpeta, titulo=None):
        self.nombre, self.carpeta, self.titulo = nombre, carpeta, titulo or nombre.replace('_', ' ').capitalize()
        self.objetos, self.avisos, self.errores = [], [], []
        self._floor = {'type': 'terrain', 'params': {'size': 40, 'shape': 'disc', 'edge': 'fade'}}
        self._light = dict(CAT['luzBase'])
        self._backdrop = {'id': 'dark', 'color': '#3a5a8c'}
        self._luz_fijada = False
        self._shots, self._track = [], []
        self._pts = []                 # (x, y, radio) de lo colocado, para repartir sin solapar
        self.registro = False          # True: construir.py escribe también Registros/<nombre>.json (ver guardar_registro)
        self._etapas = []              # (índice del primer objeto, nombre) de cada etapa de la construcción
        self.rng = random.Random(zlib_crc(nombre))

    # ── piso, fondo y luz ────────────────────────────────────────────────────────
    def piso(self, preset=None, tam=40, forma='disc', borde='fade', tipo=None, **params):
        if preset:
            if preset not in CAT['pisos']: self.errores.append(f'piso desconocido: {preset}'); return
            base = CAT['pisos'][preset]; tipo, par = base['type'], dict(base['params'])
        else: par = {}
        par.update(params); par.update({'size': tam, 'shape': forma, 'edge': borde})
        self._floor = {'type': tipo or 'terrain', 'params': par}

    def luz(self, preset=None, **over):
        self._luz_fijada = True
        if preset:
            if preset not in CAT['luces']: self.errores.append(f'luz desconocida: {preset}'); return
            self._light = {**CAT['luzBase'], **CAT['luces'][preset]}
        self._light.update(over)

    def _luz_auto(self, nombre):
        l = CAT['luzPara'].get(nombre)
        if l and not self._luz_fijada: self._light = {**CAT['luzBase'], **CAT['luces'][l]}

    def cielo(self, preset='Día', **over):
        if preset not in CAT['cielos']: self.errores.append(f'cielo desconocido: {preset}'); return
        self._backdrop = {'id': 'param', 'color': '#3a5a8c', 'background': {'v': 1, 'type': 'sky', 'params': {**CAT['cielos'][preset], **over}}}
        self._luz_auto(preset)

    def sala(self, preset='Sala blanca', **over):
        if preset not in CAT['salas']: self.errores.append(f'sala desconocida: {preset}'); return
        self._backdrop = {'id': 'param', 'color': '#3a5a8c', 'background': {'v': 1, 'type': 'room', 'params': {**CAT['salas'][preset], **over}}}
        self._luz_auto(preset)
        self.sala_d = over.get('distance', CAT['salas'][preset].get('distance', 32))

    def degradado(self, colorA, colorB, escala=0.85, **over):
        self._backdrop = {'id': 'param', 'color': '#3a5a8c', 'background': {'v': 1, 'type': 'gradient', 'params': {'colorA': colorA, 'colorB': colorB, 'scale': escala, **over}}}

    # ── objetos ────────────────────────────────────────────────────────────────────
    def obj(self, tipo, x, y, lift=0, yaw=0, scale=1, color=None, color2=None, color3=None, centro_ok=False, **params):
        if tipo not in CAT['objetos']: self.errores.append(f'tipo desconocido: {tipo}'); return None
        sch = CAT['objetos'][tipo]['params']
        for k, v in list(params.items()):
            d = sch.get(k)
            if d is None: self.avisos.append(f'{tipo}.{k}: parámetro que no existe'); continue
            if d['tipo'] == 'range' and isinstance(v, (int, float)) and not (d['min'] <= v <= d['max']):
                nuevo = min(d['max'], max(d['min'], v)); self.avisos.append(f'{tipo}.{k}={v} fuera de [{d["min"]}, {d["max"]}] → {nuevo}'); params[k] = nuevo
        if not (0.3 <= scale <= 3): self.avisos.append(f'{tipo}: escala {scale} fuera de [0.3, 3]'); scale = min(3, max(0.3, scale))
        if lift > 30: self.avisos.append(f'{tipo}: altura {lift} > 30'); lift = 30
        if abs(x) > 60 or abs(y) > 60: self.avisos.append(f'{tipo} en ({x}, {y}) fuera de ±60'); x, y = max(-60, min(60, x)), max(-60, min(60, y))
        o = {'id': f'o{len(self.objetos) + 1}', 'type': tipo, 'x': round(x, 2), 'y': round(y, 2), 'lift': round(lift, 2), 'yaw': round(((yaw + 540) % 360) - 180, 1),
             'scale': scale, 'visible': True, 'params': params}
        for k, v in (('color', color), ('color2', color2), ('color3', color3)):
            if v: o[k] = v
        # espacio central libre
        full = {**{k: d['def'] for k, d in sch.items()}, **params}
        r = _rect(tipo, full, scale)
        d_min = _dist_rect(x, y, yaw, *r) if r else max(0.0, math.hypot(x, y) - _radio(tipo, full, scale))
        elevado = lift >= 8          # por encima de las cabezas de los avatares (6,4 de alto): no estorba
        if d_min < LIBRE and not centro_ok and not elevado:
            self.errores.append(f'{tipo} en ({x:.1f}, {y:.1f}) invade el centro libre (a {d_min:.1f}; mínimo {LIBRE:g})')
        self.objetos.append(o)
        self._pts.append((x, y, _radio(tipo, full, scale)))
        return o

    def casa(self, x, y, ancho, fondo, alto, color='#e8dcc0', tejado='#a8553a', yaw=0, techo=4.2):
        """Una casa: una caja con tejado a dos aguas (dos cuñas). `ancho` va a lo largo de la fachada; `yaw` gira todo el conjunto."""
        c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
        rot = lambda dx, dy: (x + dx * c - dy * s, y + dx * s + dy * c)
        self.obj('block', x, y, 0, yaw, color=color, shape='box', sx=min(20, ancho), sy=min(20, alto), sz=min(20, fondo))
        for sg in (-1, 1):
            px, py = rot(sg * ancho / 4, 0)
            self.obj('block', px, py, alto, yaw + sg * 90, color=tejado, shape='wedge', sx=min(20, fondo + 1.2), sy=techo, sz=min(20, ancho / 2 + 0.6))

    def meseta(self, x, y, ancho, alto, colores=('#a4573a', '#b5653a', '#c4763f'), yaw=0):
        """Meseta o risco escalonado: tres cajas apiladas, cada una más estrecha y girada (alto máximo 20 en total)."""
        h = min(20, alto); hs = (h * 0.45, h * 0.33, h * 0.22); w = ancho; base = 0
        for i, (hh, c) in enumerate(zip(hs, colores)):
            self.obj('block', x + i * 0.6, y, base, yaw + i * 14, color=c, shape='box', sx=min(20, w), sy=hh, sz=min(20, w * 0.7), centro_ok=False)
            base += hh; w *= 0.72

    def fila(self, tipo, p0, p1, n, yaw=0, **kw):
        """n objetos repartidos en línea recta de p0 a p1 (ambos incluidos)."""
        for i in range(n):
            t = i / max(1, n - 1)
            self.obj(tipo, p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, yaw=yaw, **kw)

    def disperso(self, tipo, n, rmin=12, rmax=34, escala=(1, 1), colores=None, sector=None, sep=0.85, centro=(0, 0), evitar=(245, 295, 46), **kw):
        """n objetos repartidos al azar por una corona (rmin–rmax) alrededor de `centro`, sin solaparse con lo ya colocado.
        `sector` = (grado0, grado1) para limitarlo a un trozo; `colores`, una lista entre la que se elige;
        `evitar` = (grado0, grado1, rmax): trozo por donde mira la cámara de «Avatares», que se deja despejado."""
        a0, a1 = sector if sector else (0, 360)
        puestos, intentos = 0, 0
        while puestos < n and intentos < n * 60:
            intentos += 1
            r = math.sqrt(self.rng.uniform(rmin ** 2, rmax ** 2)); a = math.radians(self.rng.uniform(a0, a1))
            x, y = centro[0] + math.cos(a) * r, centro[1] + math.sin(a) * r
            sc = self.rng.uniform(*escala)
            ra = _radio(tipo, {**{k: d['def'] for k, d in CAT['objetos'][tipo]['params'].items()}, **kw}, sc)
            if evitar and r < evitar[2] and evitar[0] <= math.degrees(a) % 360 <= evitar[1]: continue
            if math.hypot(x, y) - ra < LIBRE: continue            # el borde del objeto, no solo su centro, respeta el centro libre
            if any(math.hypot(x - px, y - py) < (ra + pr) * sep for px, py, pr in self._pts): continue
            c = self.rng.choice(colores) if colores else kw.get('color')
            extra = {k: v for k, v in kw.items() if k != 'color'}
            self.obj(tipo, x, y, yaw=self.rng.uniform(-180, 180), scale=sc, color=c, **extra); puestos += 1
        if puestos < n: self.avisos.append(f'{tipo}: solo caben {puestos} de {n}')

    def anillo(self, tipos, n, radio, jitter=0.0, escala=(1, 1), mirar_fuera=True, colores=None, **kw):
        """n objetos en círculo alrededor del origen; `tipos` se reparte al azar (con la semilla de la escena)."""
        off = self.rng.random() * 360
        for i in range(n):
            a = math.radians(off + 360 * i / n); r = radio + self.rng.uniform(-jitter, jitter)
            t = tipos if isinstance(tipos, str) else self.rng.choice(tipos)
            c = self.rng.choice(colores) if colores else kw.get('color')
            extra = {k: v for k, v in kw.items() if k != 'color'}
            self.obj(t, math.cos(a) * r, math.sin(a) * r, yaw=math.degrees(a) + 90 if mirar_fuera else self.rng.uniform(-180, 180),
                     scale=self.rng.uniform(*escala), color=c, **extra)

    def etapa(self, nombre):
        """Marca el comienzo de una etapa de la construcción (para el registro: una pausa y su nombre en cada paso)."""
        self._etapas.append((len(self.objetos), nombre))

    # ── cámaras ────────────────────────────────────────────────────────────────────
    def camara(self, nombre, pos, target, fov=46):
        self._shots.append({'name': nombre, 'pos': list(pos), 'target': list(target), 'fov': fov})

    def camaras_base(self, general=((0, -46, 15), (0, 8, 4), 52), avatares=((0, -22, 5.2), (0, 0, 3.4), 44), esquina=((28, -26, 10), (0, 4, 3.6), 50), extra=()):
        """«Avatares» (el centro, el plano para ver a los personajes), «General», «Esquina» y «Contrapicado»; y los extra."""
        self._shots = []
        self.camara('Avatares', *avatares[:2], avatares[2])
        self.camara('General', *general[:2], general[2])
        self.camara('Esquina', *esquina[:2], esquina[2])
        self.camara('Contrapicado', (0, -15, 1.8), (0, 0, 4.2), 52)
        for n, pos, tgt, fov in extra: self.camara(n, pos, tgt, fov)

    # ── salida ─────────────────────────────────────────────────────────────────────
    def a_dict(self):
        shots = [{'id': f'c{i + 1}', **s} for i, s in enumerate(self._shots)]
        ids = [s['id'] for s in shots]
        gira = [ids[0], ids[2] if len(ids) > 2 else ids[0], ids[1] if len(ids) > 1 else ids[0], ids[3] if len(ids) > 3 else ids[0], ids[0]]
        track = [{'shot': s, 'move': 0 if i == 0 else 3500, 'hold': 2500 if i < len(gira) - 1 else 2000} for i, s in enumerate(gira)]
        import copy
        d = {'v': 1, 'type': 'scene', 'name': self.titulo, 'stage': 'floor', 'floor': copy.deepcopy(self._floor), 'light': self._light, 'backdrop': self._backdrop,
             'objects': copy.deepcopy(self.objetos), 'camera': {'shots': shots, 'track': track, 'loop': False, 'move': 2000}}
        self.ajustes_piso = ajustar_al_piso(d)     # nada fuera del piso (ver ajustar_al_piso)
        return d

    def guardar_registro(self, raiz=RAIZ, paso=260, pausa=1100):
        """Escribe Registros/<nombre>.json: un registro de construcción (spec docs/derecha/mundo/objetos.md) que pone los objetos
        de la escena uno a uno, en el orden en que se crearon. `paso` = ms entre objetos; `pausa` = ms extra al empezar
        cada etapa (`etapa()`). Se carga en Objetos → Registro de construcción → «Cargar registro…»."""
        return escribir_registro(self.nombre, self.a_dict()['objects'], dict(self._etapas), raiz, paso, pausa)

    def validar(self):
        if len(self.objetos) > MAX_OBJETOS: self.errores.append(f'{len(self.objetos)} objetos (máximo {MAX_OBJETOS})')
        if not self._shots: self.errores.append('sin cámaras')
        return not self.errores

    def guardar(self, raiz=RAIZ):
        d = pathlib.Path(raiz) / 'Escena' / self.carpeta; d.mkdir(parents=True, exist_ok=True)
        out = d / f'{self.nombre}.json'
        out.write_text(json.dumps(self.a_dict(), indent=1, ensure_ascii=False), encoding='utf8')
        return out


def escribir_registro(nombre, objs, etapas=None, raiz=RAIZ, paso=260, pausa=1100):
    """Registro de construcción de una lista de objetos (los de una escena, en su orden): un paso por objeto o pieza.
    `etapas` = {índice del primer objeto: nombre}; sin etapas, hay una pausa corta cada vez que cambia el tipo."""
    etapas = etapas or {}
    nom = lambda o: ('pieza ' + str(o.get('piece', {}).get('name', '')).lower()).strip() if o['type'] == 'piece' else 'estatua' if o['type'] == 'statue' else CAT['objetos'].get(o['type'], {}).get('label', o['type']).lower()
    entries, ms, etapa, previo = [], 600, '', None
    for i, o in enumerate(objs):
        if i in etapas: etapa = etapas[i]; ms += pausa
        elif not etapas and previo is not None and o['type'] != previo: ms += pausa // 3
        previo = o['type']
        entries.append({'ms': ms, 'label': f'{etapa}: {nom(o)}' if etapa else f'Añadir {nom(o)}', 'ops': [{'op': 'add', 'obj': o}]})
        ms += paso
    d = pathlib.Path(raiz) / 'Registros'; d.mkdir(parents=True, exist_ok=True)
    out = d / f'{nombre}.json'
    out.write_text(json.dumps({'v': 1, 'type': 'build-log', 'name': nombre, 'start': [], 'entries': entries,
                               'durationMs': entries[-1]['ms'] if entries else 0}, ensure_ascii=False), encoding='utf8')
    return out


def zlib_crc(s):
    import zlib
    return zlib.crc32(s.encode('utf8'))
