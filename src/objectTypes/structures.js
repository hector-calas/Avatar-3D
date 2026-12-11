import { box, cyl, clamp, range, bool, select, seat, flame } from './shared.js'

// Estructuras (spec: docs/derecha/mundo/objetos.md §4): piezas de construcción. El Bloque conserva la
// composición libre del plan original; la pared admite un hueco de puerta o de ventana.

const SHAPE_LABELS = { box: 'Caja', cylinder: 'Cilindro', cone: 'Cono', sphere: 'Esfera', wedge: 'Cuña' }

/** ¿El bloque lleva alguna deformación? (solo caja, cilindro y cono). */
const deformed = (p) => ['box', 'cylinder', 'cone'].includes(p.shape) && (p.afinado !== 1 || p.curva !== 0 || p.giro !== 0)

export const STRUCTURES = {
  block: {
    cat: 'structures', label: 'Bloque',
    colors: { color: ['Color', '#9aa4b8'] },
    params: {
      shape: select('Forma', Object.keys(SHAPE_LABELS), SHAPE_LABELS, 'box'),
      sx: range('Ancho', 0.2, 20, 0.1, 3),
      sy: range('Alto', 0.2, 20, 0.1, 1.5),
      sz: range('Fondo', 0.2, 20, 0.1, 3),
      glow: range('Brillo propio (ventana encendida)', 0, 2, 0.05, 0),
      // deformadores (caja, cilindro y cono): con los valores neutros el bloque se dibuja exactamente como siempre
      afinado: range('Afinado (cara de arriba, 1 = igual)', 0, 1.5, 0.01, 1, { showIf: { shape: ['box', 'cylinder', 'cone'] } }),
      curva:   range('Curvado (doblar hacia un lado)', -1, 1, 0.01, 0, { showIf: { shape: ['box', 'cylinder', 'cone'] } }),
      giro:    range('Torsión', -180, 180, 1, 0, { showIf: { shape: ['box', 'cylinder', 'cone'] } }),
    },
    build: (p) => {
      const c = [0, p.sy / 2, 0], s = [p.sx, p.sy, p.sz]
      if (deformed(p)) return [{ k: 'deform', shape: p.shape, size: [p.sx, p.sy, p.sz], taper: p.afinado, bend: p.curva, twist: p.giro, key: ['def', p.shape, p.sx, p.sy, p.sz, p.afinado, p.curva, p.giro].join('|'), c, s: [1, 1, 1], r: 'color', ...(p.glow > 0 ? { g: p.glow } : {}) }]
      if (p.glow > 0) return [{ k: p.shape === 'box' ? 'box' : p.shape === 'cylinder' ? 'cyl' : p.shape === 'cone' ? 'cyl' : p.shape, c, s, r: 'color', g: p.glow, ...(p.shape === 'cone' ? { top: 0 } : {}) }]
      if (p.shape === 'cylinder') return [{ k: 'cyl', c, s, r: 'color' }]
      if (p.shape === 'cone') return [{ k: 'cyl', c, s, top: 0, r: 'color' }]
      if (p.shape === 'sphere') return [{ k: 'sphere', c, s, r: 'color' }]
      if (p.shape === 'wedge') return [{ k: 'wedge', c, s, r: 'color' }]
      return [box(c, s)]
    },
    // la cara superior solo es plana en la caja y el cilindro
    // con el afinado la cara de arriba se estrecha (el doblado y la torsión se ignoran: aproximación); si casi se cierra, no hay apoyo
    support: (p) => (p.shape === 'box' || p.shape === 'cylinder'
      ? ((p.afinado ?? 1) < 0.15 ? [] : [{ shape: p.shape === 'box' ? 'box' : 'cyl', center: [0, 0], size: [p.sx * (p.afinado ?? 1), p.sz * (p.afinado ?? 1)], top: p.sy, use: 'stand' }])
      : []),
  },

  wall: {
    cat: 'structures', label: 'Pared',
    colors: { color: ['Pared', '#cfc8bb'] },
    params: {
      length: range('Largo', 3, 30, 0.1, 12),
      height: range('Alto', 2, 14, 0.1, 8),
      thick:  range('Grosor', 0.2, 2, 0.05, 0.5),
      hole:   select('Hueco', ['none', 'door', 'window'], { none: 'Ninguno', door: 'Puerta', window: 'Ventana' }, 'none'),
      holeW:  range('Ancho del hueco', 1, 8, 0.1, 3.5, { showIf: { hole: ['door', 'window'] } }),
      holeX:  range('Posición del hueco', -14, 14, 0.1, 0, { showIf: { hole: ['door', 'window'] } }),
      doorH:  range('Alto de la puerta', 2, 12, 0.1, 7.5, { showIf: { hole: ['door'] } }),
      sill:   range('Alto del alféizar', 0.5, 8, 0.1, 3, { showIf: { hole: ['window'] } }),
      winH:   range('Alto de la ventana', 0.5, 8, 0.1, 3, { showIf: { hole: ['window'] } }),
    },
    build: (p) => {
      const L = p.length, H = p.height, T = p.thick, c = [0, 0, 0]
      if (p.hole === 'none') return [box([0, H / 2, 0], [L, H, T])]
      const w = Math.min(p.holeW, L - 0.4)
      const hx = clamp(p.holeX, -L / 2 + w / 2 + 0.2, L / 2 - w / 2 - 0.2)
      const y0 = p.hole === 'door' ? 0 : Math.min(p.sill, H - 0.3)
      const y1 = p.hole === 'door' ? Math.min(p.doorH, H) : Math.min(y0 + p.winH, H)
      const parts = []
      const wl = hx - w / 2 + L / 2, wr = L / 2 - (hx + w / 2)       // tramos a izquierda y derecha del hueco
      if (wl > 0.01) parts.push(box([-L / 2 + wl / 2, H / 2, 0], [wl, H, T]))
      if (wr > 0.01) parts.push(box([L / 2 - wr / 2, H / 2, 0], [wr, H, T]))
      if (y0 > 0.01) parts.push(box([hx, y0 / 2, 0], [w, y0, T]))                // bajo la ventana
      if (H - y1 > 0.01) parts.push(box([hx, (y1 + H) / 2, 0], [w, H - y1, T]))   // dintel
      return parts.length ? parts : [box([0, H / 2, 0], [L, H, T])]
    },
    support: () => [],
  },

  column: {
    cat: 'structures', label: 'Columna',
    colors: { color: ['Fuste', '#d8d2c6'], color2: ['Base y capitel', '#bdb5a5'] },
    params: {
      height: range('Alto', 2, 16, 0.1, 8),
      radius: range('Radio', 0.3, 2, 0.05, 0.6),
      shaft:  select('Fuste', ['round', 'square'], { round: 'Redondo', square: 'Cuadrado' }, 'round'),
      ends:   bool('Base y capitel', true),
    },
    build: (p) => {
      const h = p.height, r = p.radius, e = p.ends ? 0.3 : 0
      const shaft = p.shaft === 'round' ? cyl([0, h / 2, 0], [2 * r, h - 2 * e, 2 * r]) : box([0, h / 2, 0], [2 * r, h - 2 * e, 2 * r])
      shaft.c = [0, h / 2, 0]
      const parts = [shaft]
      if (p.ends) parts.push(box([0, e / 2, 0], [r * 2.8, e, r * 2.8], 'color2'), box([0, h - e / 2, 0], [r * 2.8, e, r * 2.8], 'color2'))
      return parts
    },
    support: (p) => [seat([p.radius * 2.8, p.radius * 2.8], p.height, [0, 0], 'stand')],
  },

  platform: {
    cat: 'structures', label: 'Tarima',
    colors: { color: ['Color', '#a3866a'] },
    params: {
      length: range('Largo', 1, 20, 0.1, 6),
      width:  range('Ancho', 1, 20, 0.1, 4),
      height: range('Alto', 0.2, 4, 0.05, 0.7),
    },
    build: (p) => [box([0, p.height / 2, 0], [p.length, p.height, p.width])],
    support: (p) => [seat([p.length, p.width], p.height, [0, 0], 'stand')],
  },

  stairs: {
    cat: 'structures', label: 'Escalera',
    colors: { color: ['Peldaños', '#a09a90'] },
    params: {
      steps: range('Peldaños', 2, 16, 1, 6),
      rise:  range('Alto de cada peldaño', 0.3, 1.2, 0.05, 0.7),
      run:   range('Fondo de cada peldaño', 0.6, 2.5, 0.05, 1.2),
      width: range('Ancho', 1.5, 8, 0.1, 3.5),
    },
    // sube alejándose del espectador (hacia −z), como la cuña
    build: (p) => Array.from({ length: p.steps }, (_, i) => {
      const hh = (i + 1) * p.rise
      return box([0, hh / 2, (p.steps - 1) * p.run / 2 - i * p.run], [p.width, hh, p.run])
    }),
    support: (p) => Array.from({ length: p.steps }, (_, i) =>
      seat([p.width, p.run], (i + 1) * p.rise, [0, (p.steps - 1) * p.run / 2 - i * p.run], 'stand')),
  },

  fence: {
    cat: 'structures', label: 'Valla',
    colors: { color: ['Madera', '#8a6a3f'] },
    params: {
      length:  range('Largo', 2, 30, 0.1, 10),
      height:  range('Alto', 1, 4, 0.05, 2),
      spacing: range('Separación de los postes', 1, 5, 0.1, 2.5),
      rails:   range('Travesaños', 1, 3, 1, 2),
      postT:   range('Grosor de los postes', 0.1, 0.5, 0.05, 0.25),
    },
    build: (p) => {
      const L = p.length, H = p.height, n = Math.max(2, Math.round(L / p.spacing) + 1), parts = []
      for (let k = 0; k < n; k++) parts.push(box([-L / 2 + k * L / (n - 1), H / 2, 0], [p.postT, H, p.postT]))
      for (let j = 0; j < p.rails; j++) parts.push(box([0, H * (0.8 - j * 0.45 / Math.max(1, p.rails - 1)), p.postT / 2 + 0.05], [L, 0.18, 0.1]))
      return parts
    },
    support: () => [],
  },

  torch: {
    cat: 'structures', label: 'Antorcha',
    colors: { color: ['Mástil', '#5a3d24'], color2: ['Cazoleta', '#2a2a2d'], color3: ['Llama', '#ff9a2e'] },
    params: {
      height: range('Alto', 2, 9, 0.1, 5),
      on:     bool('Encendida', true),
    },
    build: (p) => {
      const H = p.height, parts = [
        cyl([0, H / 2, 0], [0.16, H, 0.16], 'color'),
        cyl([0, H + 0.12, 0], [0.5, 0.36, 0.5], 'color2', 1.5),
      ]
      if (p.on) parts.push(flame([0, H + 0.65, 0], [0.5, 1.0, 0.5], 'color3', 1), flame([0, H + 0.5, 0], [0.28, 0.6, 0.28], '#ffe27a', 3))
      return parts
    },
    emit: (p) => (p.on ? [{ c: [0, p.height + 0.7, 0], color: '#ff9a40', i: 45, d: 22, fl: 0.2 }] : []),
    support: () => [],
  },

  brazier: {
    cat: 'structures', label: 'Brasero',
    colors: { color: ['Metal', '#2e2c2a'], color2: ['Brasas', '#c8421a'], color3: ['Llama', '#ff9a2e'] },
    params: {
      height: range('Alto', 1, 4, 0.05, 2),
      width:  range('Ancho', 0.8, 3, 0.05, 1.6),
      on:     bool('Encendido', true),
    },
    build: (p) => {
      const H = p.height, W = p.width, parts = [
        cyl([0, H * 0.3, 0], [0.18, H * 0.6, 0.18], 'color'),
        cyl([0, 0.06, 0], [W * 0.6, 0.12, W * 0.6], 'color'),
        cyl([0, H * 0.6 + 0.2, 0], [W, 0.4, W], 'color', 0.7),
      ]
      if (p.on) parts.push({ ...cyl([0, H * 0.6 + 0.38, 0], [W * 0.62, 0.06, W * 0.62], 'color2'), g: 1.2 }, flame([0, H * 0.6 + 0.4 + W * 0.3, 0], [W * 0.5, W * 0.6, W * 0.5], 'color3', 0.5))
      return parts
    },
    emit: (p) => (p.on ? [{ c: [0, p.height * 0.6 + 0.4 + p.width * 0.35, 0], color: '#ff9a40', i: 40 * p.width / 1.6, d: 20, fl: 0.2 }] : []),
    support: () => [],
  },
}
