import { box, cyl, ball, range, bool, select, seat } from './shared.js'

// Vehículos estáticos (spec: docs/derecha/mundo/objetos.md §4): formas de cajas, cilindros y conos. Medidas con 1 m ≈ 3,65 (el avatar
// mide 6,4). Miran hacia +z (de frente a la cámara con giro 0); las ruedas llevan el eje en X. Los colores: `color` la
// carrocería, `color2` un detalle (carga, vela, franja) y `color3` los neumáticos y piezas oscuras. Cristales y faros usan
// colores fijos. Los techos de coche, furgoneta y autobús son superficie de apoyo (el avatar puede subirse).

const R90 = Math.PI / 2
const GLASS = '#1d2a38', HUB = '#b9bdc6', LIGHT = '#fff3c0', RED = '#e03030'
const wheel = (x, y, z, r, w = 0.8) => [
  { ...cyl([x, y, z], [2 * r, w, 2 * r], 'color3'), rot: [0, 0, R90] },
  { ...cyl([x + Math.sign(x || 1) * (w / 2 + 0.01), y, z], [1.1 * r, 0.06, 1.1 * r], HUB), rot: [0, 0, R90] },
]
const glow = (c, s, col) => ({ ...box(c, s, col), g: 1 })
/** Barra entre dos puntos del plano (y, z), de grosor t. */
const bar = (a, b, t, role = 'color', x = 0) => {
  const dy = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dy, dz)
  return { ...box([x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [t, t, L], role), rot: [-Math.atan2(dy, dz), 0, 0] }
}

const KINDS = { sedan: 'Berlina', hatch: 'Compacto', pickup: 'Pickup', sport: 'Deportivo' }

export const VEHICLES = {
  car: {
    cat: 'vehicles', label: 'Coche',
    colors: { color: ['Carrocería', '#c8352b'], color2: ['Franja', '#f2efe6'], color3: ['Neumáticos', '#1a1a1c'] },
    params: {
      kind:   select('Tipo', Object.keys(KINDS), KINDS, 'sedan'),
      length: range('Largo', 10, 20, 0.1, 15),
      lights: bool('Faros encendidos', false),
    },
    build: (p) => {
      const L = p.length, W = L * 0.44, r = 1.15
      const cab = { sedan: [0.42, -0.04, 1.8], hatch: [0.56, -0.1, 1.8], pickup: [0.3, 0.16, 1.9], sport: [0.38, -0.08, 1.25] }[p.kind]
      const [len, cz, h] = [cab[0] * L, cab[1] * L, cab[2]], bw = W * 0.88, base = 2.9
      const parts = [
        box([0, 1.8, 0], [W, 2.2, L]),
        box([0, 0.95, L / 2 + 0.05], [W * 0.96, 0.5, 0.15], 'color3'), box([0, 0.95, -L / 2 - 0.05], [W * 0.96, 0.5, 0.15], 'color3'),
        box([0, base + h / 2, cz], [bw, h, len]),
        box([0, base + h * 0.5, cz], [bw + 0.06, h * 0.55, len - 1.3], GLASS),
        box([0, base + h * 0.5, cz], [bw - 1.1, h * 0.55, len + 0.06], GLASS),
        glow([W * 0.32, 2.2, L / 2 + 0.03], [1.3, 0.55, 0.1], LIGHT), glow([-W * 0.32, 2.2, L / 2 + 0.03], [1.3, 0.55, 0.1], LIGHT),
        glow([W * 0.32, 2.2, -L / 2 - 0.03], [1.1, 0.5, 0.1], RED), glow([-W * 0.32, 2.2, -L / 2 - 0.03], [1.1, 0.5, 0.1], RED),
        box([0, 2.95, 0], [W * 0.25, 0.05, L * 1.001], 'color2'),
      ]
      if (p.kind === 'pickup') for (const s of [-1, 1]) parts.push(box([s * (W / 2 - 0.1), base + 0.3, -L * 0.27], [0.2, 0.7, L * 0.4]))
      if (p.kind === 'pickup') parts.push(box([0, base + 0.3, -L * 0.47], [W, 0.7, 0.2]))
      for (const sx of [-1, 1]) for (const z of [-1, 1]) parts.push(...wheel(sx * (W / 2 - 0.35), r, z * L * 0.31, r))
      return parts
    },
    support: (p) => { const L = p.length; return p.kind === 'pickup' ? [] : [seat([L * 0.44 * 0.7, L * 0.3], 2.9 + 1.8, [0, -0.04 * L], 'stand')] },
  },

  van: {
    cat: 'vehicles', label: 'Furgoneta',
    colors: { color: ['Carrocería', '#f2efe6'], color2: ['Franja', '#2c6fb7'], color3: ['Neumáticos', '#1a1a1c'] },
    params: { length: range('Largo', 14, 24, 0.1, 18), lights: bool('Faros encendidos', false) },
    build: (p) => {
      const L = p.length, W = L * 0.4, r = 1.2
      const parts = [
        box([0, 3.4, -L * 0.1], [W, 5.4, L * 0.8]),
        box([0, 2.2, L * 0.37], [W, 2.8, L * 0.26]),
        box([0, 3.9, L * 0.37], [W * 0.9, 1.6, L * 0.2], GLASS),
        box([0, 4.0, L * 0.246], [W * 0.9, 1.7, 0.1], GLASS),
        box([0, 3.2, -L * 0.1], [W + 0.04, 0.9, L * 0.8 + 0.04], 'color2'),
        box([0, 1.0, L / 2 + 0.05], [W * 0.98, 0.5, 0.2], 'color3'), box([0, 1.0, -L / 2 - 0.05], [W * 0.98, 0.5, 0.2], 'color3'),
        glow([W * 0.32, 2.2, L / 2 + 0.03], [1.3, 0.6, 0.1], LIGHT), glow([-W * 0.32, 2.2, L / 2 + 0.03], [1.3, 0.6, 0.1], LIGHT),
        glow([W * 0.32, 2.4, -L / 2 - 0.03], [1.0, 0.7, 0.1], RED), glow([-W * 0.32, 2.4, -L / 2 - 0.03], [1.0, 0.7, 0.1], RED),
      ]
      for (const sx of [-1, 1]) for (const z of [-1, 1]) parts.push(...wheel(sx * (W / 2 - 0.35), r, (z > 0 ? 0.3 : -0.3) * L, r, 0.9))
      return parts
    },
    support: (p) => [seat([p.length * 0.4 * 0.8, p.length * 0.6], 6.1, [0, -p.length * 0.1], 'stand')],
  },

  bus: {
    cat: 'vehicles', label: 'Autobús',
    colors: { color: ['Carrocería', '#e8b02a'], color2: ['Franja', '#c43b2f'], color3: ['Neumáticos', '#1a1a1c'] },
    params: { length: range('Largo', 24, 44, 0.5, 34) },
    build: (p) => {
      const L = p.length, W = 9, H = 8.4, r = 1.6
      const parts = [
        box([0, 1.0 + H / 2, 0], [W, H, L]),
        box([0, 1.0 + H * 0.2, 0], [W + 0.04, 1.0, L + 0.04], 'color2'),
        box([0, 1.0 + H * 0.62, 0], [W + 0.06, 2.6, L - 5], GLASS),
        box([0, 1.0 + H * 0.62, L / 2 + 0.03], [W - 1, 3.2, 0.06], GLASS),
        box([0, 1.0 + H * 0.62, -L / 2 - 0.03], [W - 2, 2.2, 0.06], GLASS),
        box([W / 2 + 0.04, 1.0 + 2.2, L * 0.3], [0.08, 4.2, 2.2], GLASS),
        glow([W * 0.33, 2.2, L / 2 + 0.03], [1.4, 0.7, 0.1], LIGHT), glow([-W * 0.33, 2.2, L / 2 + 0.03], [1.4, 0.7, 0.1], LIGHT),
        glow([W * 0.33, 2.2, -L / 2 - 0.03], [1.2, 0.7, 0.1], RED), glow([-W * 0.33, 2.2, -L / 2 - 0.03], [1.2, 0.7, 0.1], RED),
      ]
      for (const sx of [-1, 1]) for (const z of [0.32, -0.3, -0.4]) parts.push(...wheel(sx * (W / 2 - 0.4), r, z * L, r, 1.1))
      return parts
    },
    support: (p) => [seat([6.4, p.length * 0.9], 9.4, [0, 0], 'stand')],
  },

  truck: {
    cat: 'vehicles', label: 'Camión',
    colors: { color: ['Cabina', '#2f6a4a'], color2: ['Caja de carga', '#d8d4c8'], color3: ['Neumáticos', '#1a1a1c'] },
    params: { length: range('Largo', 24, 44, 0.5, 32), tipper: bool('Caja volquete (inclinada)', false) },
    build: (p) => {
      const L = p.length, W = 8.4, r = 1.7, cabL = 8
      const parts = [
        box([0, 2.0, 0], [W * 0.8, 1.6, L], 'color3'),
        box([0, 1.0 + 3.8 + 0.8, L / 2 - cabL / 2], [W, 7.2, cabL]),
        box([0, 6.6, L / 2 - 0.9], [W * 0.88, 2.6, 0.08], GLASS),
        box([W / 2 + 0.03, 6.6, L / 2 - 3.4], [0.06, 2.6, 4], GLASS), box([-W / 2 - 0.03, 6.6, L / 2 - 3.4], [0.06, 2.6, 4], GLASS),
        box([0, 2.8, L / 2 + 0.05], [W + 0.2, 0.9, 0.3], 'color3'),
        glow([W * 0.33, 4.4, L / 2 - 0.02], [1.5, 0.8, 0.1], LIGHT), glow([-W * 0.33, 4.4, L / 2 - 0.02], [1.5, 0.8, 0.1], LIGHT),
      ]
      const bedL = L - cabL - 1, bz = -L / 2 + bedL / 2
      const cargo = box([0, 3.6 + 3.2, bz], [W + 0.2, 6.4, bedL], 'color2')
      parts.push(p.tipper ? { ...cargo, rot: [0.35, 0, 0], c: [0, 7.6, bz - 1] } : cargo)
      for (const sx of [-1, 1]) for (const z of [0.5 * L - 4, -0.5 * L + 6, -0.5 * L + 2.6]) parts.push(...wheel(sx * (W / 2 - 0.5), r, z, r, 1.2))
      return parts
    },
    support: () => [],
  },

  bicycle: {
    cat: 'vehicles', label: 'Bicicleta',
    colors: { color: ['Cuadro', '#2b6cc4'], color2: ['Sillín y manillar', '#222226'], color3: ['Neumáticos', '#1a1a1c'] },
    params: { size: range('Tamaño', 0.7, 1.6, 0.05, 1) },
    build: (p) => {
      const k = p.size, r = 1.2 * k, t = 0.13 * k, parts = []
      for (const z of [-2.3 * k, 2.3 * k]) {
        parts.push({ ...cyl([0, r, z], [2 * r, 0.22 * k, 2 * r], 'color3'), rot: [0, 0, R90] })
        parts.push({ ...cyl([0, r, z], [1.55 * r, 0.26 * k, 1.55 * r], '#d8d8dc'), rot: [0, 0, R90] })
        parts.push({ ...cyl([0, r, z], [1.6 * r, 0.3 * k, 1.6 * r], 'color3', 1), rot: [0, 0, R90] })
      }
      const bb = [r * 0.95, 0], seatTop = [r + 1.9 * k, -0.9 * k], head = [r + 1.9 * k, 1.6 * k]
      parts.push(bar([r, -2.3 * k], seatTop, t), bar(bb, seatTop, t), bar([r, -2.3 * k], bb, t), bar(seatTop, head, t), bar(bb, head, t),
        bar(head, [r, 2.3 * k], t), bar([r + 2.1 * k, 1.5 * k], [r + 2.3 * k, 1.6 * k], t, 'color2'))
      parts.push(box([0, r + 2.15 * k, -1.05 * k], [0.28 * k, 0.12 * k, 0.9 * k], 'color2'), box([0, r + 2.35 * k, 1.5 * k], [1.5 * k, 0.1 * k, 0.1 * k], 'color2'))
      return parts
    },
    support: () => [],
  },

  motorcycle: {
    cat: 'vehicles', label: 'Moto',
    colors: { color: ['Depósito y carenado', '#d0382b'], color2: ['Asiento', '#202024'], color3: ['Neumáticos y motor', '#1a1a1c'] },
    params: { lights: bool('Faro encendido', false) },
    build: () => {
      const r = 1.25, parts = []
      for (const z of [-3.2, 3.2]) parts.push({ ...cyl([0, r, z], [2 * r, 0.7, 2 * r], 'color3'), rot: [0, 0, R90] }, { ...cyl([0.37, r, z], [1.1 * r, 0.05, 1.1 * r], HUB), rot: [0, 0, R90] })
      parts.push(
        box([0, 2.4, -0.2], [1.5, 1.5, 3.0], 'color3'),
        box([0, 3.6, 0.7], [1.3, 1.2, 2.2]),
        box([0, 3.6, -1.7], [1.1, 0.4, 3.0], 'color2'),
        box([0, 3.0, -3.0], [0.9, 0.9, 1.6]),
        bar([r, 3.2], [4.0, 2.2], 0.18, 'color3', 0.45), bar([r, 3.2], [4.0, 2.2], 0.18, 'color3', -0.45),
        box([0, 4.4, 2.4], [2.6, 0.18, 0.18], 'color2'),
        glow([0, 3.8, 3.0], [0.9, 0.9, 0.5], LIGHT),
        bar([1.7, -1.5], [1.4, -3.2], 0.2, 'color3', 0.5), box([0.7, 1.3, -1.5], [0.2, 0.2, 1.0], '#8a8f98'),
      )
      return parts
    },
    support: () => [],
  },

  boat: {
    cat: 'vehicles', label: 'Barca',
    colors: { color: ['Casco', '#8a5a2f'], color2: ['Vela y detalle', '#f2ead0'], color3: ['Interior y mástil', '#5a3a20'] },
    params: {
      kind:   select('Tipo', ['row', 'sail', 'motor'], { row: 'De remos', sail: 'De vela', motor: 'Lancha' }, 'row'),
      length: range('Largo', 10, 40, 0.5, 20),
    },
    build: (p) => {
      const L = p.length, W = L * 0.3, bowL = L * 0.3, H = p.kind === 'motor' ? 1.6 : 1.4, y0 = -0.3
      const parts = [
        box([0, y0 + H / 2, -bowL / 2], [W, H, L - bowL]),
        { ...cyl([0, y0 + H / 2, L / 2 - bowL], [W, bowL * 1.0, H], 'color', 0), rot: [R90, 0, 0], c: [0, y0 + H / 2, L / 2 - bowL * 0.5] },
        box([0, y0 + H + 0.02, -bowL / 2], [W - 0.7, 0.05, L - bowL - 0.7], 'color3'),
      ]
      if (p.kind === 'row') {
        for (const z of [-L * 0.1, L * 0.12]) parts.push(box([0, y0 + H - 0.15, z], [W, 0.18, 0.7], 'color3'))
        for (const s of [-1, 1]) parts.push({ ...cyl([s * (W / 2 + 1.2), y0 + H + 0.4, 0], [0.12, 5, 0.12], 'color3'), rot: [0, 0, s * 1.0] })
      }
      if (p.kind === 'sail') {
        parts.push(cyl([0, y0 + H + L * 0.3, L * 0.08], [0.2, L * 0.6, 0.2], 'color3'),
          { k: 'wedge', c: [0, y0 + H + L * 0.3 + 0.2, L * 0.08 - L * 0.17], s: [0.08, L * 0.52, L * 0.34], r: 'color2', rot: [0, Math.PI, 0] },
          box([0, y0 + H + 0.9, -L * 0.1], [0.14, 0.14, L * 0.36], 'color3'))
      }
      if (p.kind === 'motor') {
        parts.push(box([0, y0 + H + 1.0, L * 0.06], [W * 0.7, 1.9, L * 0.22], 'color2'), box([0, y0 + H + 1.2, L * 0.12], [W * 0.7 + 0.04, 0.9, L * 0.1], GLASS),
          box([0, y0 + H + 0.7, -L * 0.45], [0.5, 1.4, 0.6], 'color3'))
      }
      return parts
    },
    support: () => [],
  },

  plane: {
    cat: 'vehicles', label: 'Avioneta',
    colors: { color: ['Fuselaje', '#e9e6df'], color2: ['Franjas y alas', '#c43b2f'], color3: ['Ruedas y hélice', '#1a1a1c'] },
    params: { length: range('Largo', 16, 40, 0.5, 26) },
    build: (p) => {
      const L = p.length, R = L * 0.075, y = R + 2.6, nose = L * 0.16
      const parts = [
        { ...cyl([0, y, 0], [2 * R, L * 0.68, 2 * R]), rot: [R90, 0, 0] },
        { ...cyl([0, y, L * 0.34 + nose / 2], [2 * R, nose, 2 * R], 'color2', 0.35), rot: [R90, 0, 0] },
        { ...cyl([0, y + R * 0.1, -L * 0.34 - L * 0.1], [2 * R, L * 0.2, 2 * R], 'color', 0.3), rot: [-R90, 0, 0] },
        box([0, y + R * 0.15, L * 0.08], [L * 1.0, 0.35, L * 0.2], 'color2'),
        box([0, y + R * 0.1, -L * 0.45], [L * 0.38, 0.25, L * 0.12], 'color2'),
        box([0, y + R * 0.9, -L * 0.45], [0.3, R * 1.7, L * 0.13], 'color2'),
        box([0, y + R * 0.55, L * 0.17], [R * 1.5, R * 0.6, L * 0.16], GLASS),
        box([0, y, L * 0.34 + nose + 0.1], [0.25, L * 0.2, 0.15], 'color3'),
        box([0, y, L * 0.34 + nose + 0.1], [L * 0.2, 0.25, 0.15], 'color3'),
      ]
      for (const s of [-1, 1]) {
        parts.push(box([s * R * 0.9, y - R - 0.5, L * 0.12], [0.25, 1.7, 0.25], 'color3'), { ...cyl([s * R * 0.9, 0.9, L * 0.12], [1.8, 0.6, 1.8], 'color3'), rot: [0, 0, R90] })
      }
      parts.push(box([0, y - R - 0.4, L * 0.38], [0.25, 1.5, 0.25], 'color3'), { ...cyl([0, 0.75, L * 0.38], [1.5, 0.5, 1.5], 'color3'), rot: [0, 0, R90] })
      return parts
    },
    support: () => [],
  },

  train: {
    cat: 'vehicles', label: 'Tren',
    colors: { color: ['Locomotora', '#2a4a7a'], color2: ['Vagones', '#c8b48a'], color3: ['Ruedas y vía', '#1f1f22'] },
    params: {
      wagons: range('Vagones', 0, 4, 1, 1),
      track:  bool('Con vía', true),
    },
    build: (p) => {
      const W = 8.4, locoL = 26, wagL = 24, gap = 1.2, n = p.wagons, r = 1.5, parts = []
      const total = locoL + n * (wagL + gap), z0 = total / 2 - locoL / 2
      parts.push(
        box([0, 2.0 + 3.2, z0], [W, 6.4, locoL]),
        { ...cyl([0, 6.8, z0 + locoL * 0.18], [4.6, locoL * 0.5, 4.6], 'color'), rot: [R90, 0, 0] },
        cyl([0, 9.5, z0 + locoL * 0.42], [1.6, 3.4, 1.6], 'color3', 1.5),
        box([0, 8.8, z0 - locoL * 0.28], [W, 5.6, locoL * 0.36]),
        box([0, 9.6, z0 - locoL * 0.28 + 0.05], [W + 0.06, 2.0, locoL * 0.3], GLASS),
        box([0, 12.0, z0 - locoL * 0.28], [W + 0.6, 0.4, locoL * 0.4], 'color3'),
        glow([0, 6.4, z0 + locoL / 2 + 0.03], [1.6, 1.6, 0.1], LIGHT),
        box([0, 1.6, z0 + locoL / 2 + 0.6], [W * 0.9, 1.2, 1.2], 'color3'))
      for (const sx of [-1, 1]) for (const dz of [-9, -5, -1, 3, 7, 10]) parts.push({ ...cyl([sx * (W / 2 - 0.4), r, z0 + dz], [2 * r, 0.7, 2 * r], 'color3'), rot: [0, 0, R90] })
      for (let i = 0; i < n; i++) {
        const z = z0 - locoL / 2 - gap - wagL / 2 - i * (wagL + gap)
        parts.push(box([0, 2.0 + 3.6, z], [W, 7.2, wagL], 'color2'), box([0, 7.4, z], [W + 0.06, 2.4, wagL - 3], GLASS), box([0, 9.4, z], [W - 0.6, 0.4, wagL - 0.6], 'color3'))
        for (const sx of [-1, 1]) for (const dz of [-8, -5.5, 5.5, 8]) parts.push({ ...cyl([sx * (W / 2 - 0.4), r, z + dz], [2 * r, 0.7, 2 * r], 'color3'), rot: [0, 0, R90] })
      }
      if (p.track) {
        const len = total + 20
        for (const sx of [-1, 1]) parts.push(box([sx * 3.9, 0.12, 0], [0.5, 0.24, len], '#8a8f98'))
        for (let z = -len / 2 + 1; z < len / 2; z += 2.4) parts.push(box([0, 0.06, z], [11, 0.12, 0.8], '#5a4430'))
      }
      return parts
    },
    support: () => [],
  },
}
