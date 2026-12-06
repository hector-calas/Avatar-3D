import { cyl, ball, cone, rand, range, select, bool, flame, smoke, water, box } from './shared.js'

// Naturaleza (spec: docs/derecha/mundo/objetos.md §4). Formas estilizadas de elipsoides, conos y cilindros,
// como el cuerpo del avatar. Las irregularidades salen de una semilla: misma semilla, mismo objeto.

export const NATURE = {
  pine: {
    cat: 'nature', label: 'Pino',
    colors: { color: ['Follaje', '#2f6b45'], color2: ['Tronco', '#5e4630'] },
    params: {
      height: range('Alto', 4, 24, 0.5, 14),
      width:  range('Ancho de la copa', 1, 6, 0.1, 3),
      layers: range('Capas', 2, 7, 1, 4),
    },
    build: (p) => {
      const H = p.height, trunkH = H * 0.16, n = p.layers
      const coneH = (H - trunkH) * (1.6 / (n + 0.6))
      const step = n > 1 ? (H - trunkH - coneH) / (n - 1) : 0
      const parts = [cyl([0, trunkH / 2 + 0.2, 0], [Math.max(0.3, p.width * 0.18), trunkH + 0.4, Math.max(0.3, p.width * 0.18)], 'color2')]
      for (let k = 0; k < n; k++) {
        const r = p.width * (1 - 0.5 * (n > 1 ? k / (n - 1) : 0))
        parts.push(cone([0, trunkH + k * step + coneH / 2, 0], [2 * r, coneH, 2 * r]))
      }
      return parts
    },
    support: () => [],
  },

  tree: {
    cat: 'nature', label: 'Árbol',
    colors: { color: ['Copa', '#4f8a3f'], color2: ['Tronco', '#6a4a2e'] },
    params: {
      height: range('Alto', 5, 24, 0.5, 12),
      crown:  range('Radio de la copa', 1.5, 8, 0.1, 4),
      trunk:  range('Grosor del tronco', 0.2, 1.5, 0.05, 0.5),
      puffs:  range('Masas de la copa', 1, 5, 1, 3),
    },
    build: (p) => {
      const H = p.height, R = Math.min(p.crown, H * 0.42)
      const parts = [cyl([0, (H - R) / 2 + 0.1, 0], [p.trunk * 1.8, H - R + 0.2, p.trunk * 1.8], 'color2', 0.55)]
      parts.push(ball([0, H - R * 0.95, 0], [2 * R, 1.9 * R, 2 * R]))
      for (let k = 1; k < p.puffs; k++) {
        const a = k * 2.4, d = R * 0.72, r = R * (0.7 - 0.05 * k)
        parts.push(ball([Math.cos(a) * d, H - R * (1.1 - 0.22 * (k % 2)) , Math.sin(a) * d], [2 * r, 1.8 * r, 2 * r]))
      }
      return parts
    },
    support: () => [],
  },

  bush: {
    cat: 'nature', label: 'Arbusto',
    colors: { color: ['Hojas', '#44803a'] },
    params: {
      width:  range('Ancho', 1, 6, 0.1, 2.5),
      height: range('Alto', 0.5, 4, 0.1, 1.5),
      masses: range('Masas', 1, 7, 1, 4),
    },
    build: (p) => {
      const parts = []
      for (let k = 0; k < p.masses; k++) {
        const a = k * 2.4, d = k === 0 ? 0 : p.width * 0.26 * Math.sqrt(k), r = p.width * 0.36 * (1 - 0.05 * k), sy = p.height * (1 - 0.07 * k)
        parts.push(ball([Math.cos(a) * d, sy * 0.46, Math.sin(a) * d], [2 * r, sy, 2 * r]))
      }
      return parts
    },
    support: () => [],
  },

  rock: {
    cat: 'nature', label: 'Roca',
    colors: { color: ['Piedra', '#8c8b88'] },
    params: {
      size:   range('Tamaño', 0.5, 8, 0.1, 2),
      squash: range('Aplastamiento', 0.3, 1, 0.05, 0.65),
      irreg:  range('Irregularidad', 0, 1, 0.05, 0.5),
      seed:   range('Forma (semilla)', 1, 50, 1, 7),
    },
    build: (p) => {
      const r = rand(p.seed), S = p.size, h = S * p.squash
      const parts = [ball([0, h * 0.42, 0], [S, h, S * 0.85])]
      for (let k = 0; k < 3; k++) {
        const a = r() * 6.28, d = S * 0.32 * p.irreg * (0.6 + r() * 0.8), f = 0.45 + r() * 0.3 * (0.4 + p.irreg)
        parts.push(ball([Math.cos(a) * d, h * 0.3 * (0.6 + r() * 0.5), Math.sin(a) * d], [S * f, h * f * 1.1, S * f * 0.9]))
      }
      return parts
    },
    support: () => [],
  },

  log: {
    cat: 'nature', label: 'Tronco',
    colors: { color: ['Corteza', '#6e5033'], color2: ['Corte', '#c9a56a'] },
    params: {
      length: range('Largo (o alto)', 0.5, 12, 0.1, 5),
      radius: range('Radio', 0.2, 1.5, 0.05, 0.5),
      pose:   select('Postura', ['lying', 'upright'], { lying: 'Tumbado', upright: 'De pie' }, 'lying'),
    },
    build: (p) => {
      const L = p.length, r = p.radius
      if (p.pose === 'upright') return [cyl([0, L / 2, 0], [2 * r, L, 2 * r]), cyl([0, L + 0.01, 0], [1.9 * r, 0.04, 1.9 * r], 'color2')]
      const rot = [0, 0, Math.PI / 2]
      return [
        { ...cyl([0, r, 0], [2 * r, L, 2 * r]), rot },
        { ...cyl([L / 2 + 0.01, r, 0], [1.9 * r, 0.04, 1.9 * r], 'color2'), rot },
        { ...cyl([-L / 2 - 0.01, r, 0], [1.9 * r, 0.04, 1.9 * r], 'color2'), rot },
      ]
    },
    // el tronco de pie es un tocón donde sentarse (o una plataforma si es alto); tumbado no se usa
    support: (p) => (p.pose === 'upright'
      ? [{ shape: 'cyl', center: [0, 0], size: [2 * p.radius, 2 * p.radius], top: p.length, use: p.length <= 1.8 ? 'sit' : 'stand' }]
      : []),
  },

  flower: {
    cat: 'nature', label: 'Flor',
    colors: { color: ['Pétalos', '#e85a8a'], color2: ['Tallo', '#4f8a3f'], color3: ['Centro', '#f2c230'] },
    params: {
      height: range('Alto', 0.3, 3, 0.05, 1.6),
      head:   range('Tamaño de la flor', 0.15, 0.8, 0.01, 0.45),
      petals: range('Pétalos', 4, 10, 1, 6),
    },
    build: (p) => {
      const h = p.height, R = p.head
      const parts = [cyl([0, h / 2, 0], [0.07, h, 0.07], 'color2'), ball([0, h, 0], [R * 0.55, R * 0.3, R * 0.55], 'color3')]
      for (let k = 0; k < p.petals; k++) {
        const a = (k / p.petals) * Math.PI * 2
        parts.push({ ...ball([Math.cos(a) * R * 0.5, h, Math.sin(a) * R * 0.5], [R * 0.62, R * 0.1, R * 0.3]), rot: [0, -a, 0] })
      }
      return parts
    },
    support: () => [],
  },

  campfire: {
    cat: 'nature', label: 'Hoguera',
    colors: { color: ['Piedras', '#6b6b70'], color2: ['Leños', '#5a3a22'], color3: ['Llama', '#ff9a2e'] },
    params: {
      size:  range('Tamaño', 0.5, 2.5, 0.05, 1),
      on:    bool('Encendida', true),
      smoke: bool('Con humo', true, { showIf: { on: ['true'] } }),
    },
    build: (p) => {
      const k = p.size, parts = []
      for (let i = 0; i < 9; i++) {                                        // anillo de piedras
        const a = (i / 9) * Math.PI * 2
        parts.push({ ...ball([Math.cos(a) * 0.95 * k, 0.17 * k, Math.sin(a) * 0.95 * k], [0.5 * k, 0.34 * k, 0.42 * k]), rot: [0, -a, 0] })
      }
      for (let i = 0; i < 4; i++) {                                        // leños cruzados
        const a = (i / 4) * Math.PI * 2 + 0.4
        parts.push({ ...cyl([Math.cos(a) * 0.2 * k, 0.28 * k, Math.sin(a) * 0.2 * k], [0.18 * k, 1.1 * k, 0.18 * k], 'color2'), rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] })
      }
      if (p.on) {
        parts.push(flame([0, 0.8 * k, 0], [0.8 * k, 1.5 * k, 0.8 * k], 'color3', 0), flame([0.05 * k, 0.6 * k, 0], [0.45 * k, 1.0 * k, 0.45 * k], '#ffe27a', 2))
        if (p.smoke) parts.push(smoke([0, 1.7 * k, 0], [0.7 * k, 5 * k, 0.7 * k], 6))
      }
      return parts
    },
    emit: (p) => (p.on ? [{ c: [0, 1.0 * p.size, 0], color: '#ff9a40', i: 90 * p.size, d: 30, fl: 0.18 }] : []),
    support: () => [],
  },

  water: {
    cat: 'nature', label: 'Agua',
    colors: { color: ['Agua', '#2f7fa8'], color2: ['Espuma y orilla', '#e8f2f4'] },
    params: {
      width:  range('Ancho', 2, 60, 0.5, 20),
      depth:  range('Fondo', 2, 60, 0.5, 12),
      waves:  range('Altura de las olas', 0, 0.6, 0.01, 0.1),
      freq:   range('Frecuencia de las olas', 0.3, 3, 0.05, 1),
      speed:  range('Velocidad', 0, 3, 0.05, 1),
      flow:   range('Dirección de la corriente (grados)', -180, 180, 5, 0),
      foam:   bool('Espuma en la orilla', true),
      opacity: range('Transparencia', 0.4, 1, 0.01, 0.85),
    },
    build: (p) => {
      const a = (p.flow * Math.PI) / 180, W = p.width, D = p.depth
      const parts = [water([0, 0.12, 0], W, D, 'color', { amp: p.waves, fq: p.freq, speed: p.speed, flow: [Math.cos(a), Math.sin(a)], op: p.opacity })]
      if (p.foam) {
        const t = 0.35
        parts.push(box([0, 0.1, D / 2 - t / 2], [W, 0.06, t], 'color2'), box([0, 0.1, -D / 2 + t / 2], [W, 0.06, t], 'color2'),
          box([W / 2 - t / 2, 0.1, 0], [t, 0.06, D - 2 * t], 'color2'), box([-W / 2 + t / 2, 0.1, 0], [t, 0.06, D - 2 * t], 'color2'))
      }
      return parts
    },
    support: () => [],
  },
}
