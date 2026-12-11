import { box, range, bool, select, seat, rand } from './shared.js'

// Objetos flotantes (spec: docs/derecha/mundo/objetos.md §12): fragmentos de suelo que flotan en el vacío y se mueven solos por
// una trayectoria que sale de una semilla (misma semilla, misma trayectoria). Son soporte móvil: el avatar que está encima viaja
// con ellos (supports.js y Face.jsx). Un tipo con `motion(params, t)` se mueve; no se agrupa en piezas.

const SHAPES = { disc: 'Disco', square: 'Cuadrada' }

const coefCache = new Map()
/** Frecuencias y fases de la trayectoria de una semilla (se calculan una vez). */
function coef(seed) {
  if (!coefCache.has(seed)) {
    const r = rand(seed + 1)
    coefCache.set(seed, { f: [0.8 + 0.4 * r(), 1.5 + 0.7 * r(), 1.1 + 0.5 * r(), 0.7 + 0.4 * r(), 1.9 + 0.8 * r()], ph: [0, 1, 2, 3, 4].map(() => r() * Math.PI * 2) })
  }
  return coefCache.get(seed)
}

/**
 * Cuánto se ha desplazado la isla en el instante `t` (s) respecto a su punto de colocación (el centro de su trayectoria):
 * { x, y, lift } en coordenadas del escenario, con |x| y |y| ≤ recorrido y |lift| ≤ vaivén/2. Dos ondas por eje con frecuencias
 * incomparables → trayectoria que no se repite en seguida, sin saltos ni sacudidas (derivada continua). Velocidad horizontal
 * punta ≈ 0,3·velocidad·recorrido·(1 a 1,4) u/s.
 */
export function islandMotion(p, t) {
  if (!p.moves) return { x: 0, y: 0, lift: 0 }
  const { f, ph } = coef(p.seed), w = 0.3 * p.speed
  return {
    x: p.travel * (0.6 * Math.sin(w * f[0] * t + ph[0]) + 0.4 * Math.sin(w * f[1] * t + ph[1])),
    y: p.travel * (0.6 * Math.sin(w * f[2] * t + ph[2]) + 0.4 * Math.sin(w * f[3] * t + ph[3])),
    lift: (p.bob * Math.sin(w * f[4] * t + ph[4])) / 2,
  }
}

export const FLOATING = {
  island: {
    cat: 'floating', label: 'Isla flotante', defaultLift: 3, liftMin: -2,   // liftMin: puede bajar su losa hasta dejar la cara superior al nivel del piso (lift = −grosor); defaultLift: al crearla suelta
    colors: { color: ['Superficie', '#6f9a4e'], color2: ['Roca', '#7d6e60'] },
    params: {
      shape:  select('Forma', Object.keys(SHAPES), SHAPES, 'disc'),
      size:   range('Tamaño (diámetro o lado)', 1.5, 20, 0.1, 4),   // la ficha no lo edita: es el de la isla capturada (10 a 20)
      thick:  range('Grosor de la losa', 0.3, 2, 0.05, 0.6),
      moves:  bool('Se mueve sola', true),
      travel: range('Recorrido (radio de la trayectoria)', 0, 25, 0.5, 8),
      speed:  range('Velocidad', 0.1, 3, 0.05, 1),
      bob:    range('Vaivén vertical', 0, 3, 0.05, 0.5),
      seed:   range('Semilla de la trayectoria', 0, 999, 1, 1),
    },
    build: (p) => {
      const s = p.size, h = p.thick, g = Math.min(0.18, h * 0.35), d = Math.max(1.2, s * 0.7)
      if (p.shape === 'square') {
        return [
          box([0, (h - g) / 2, 0], [s, h - g, s], 'color2'), box([0, h - g / 2, 0], [s, g, s], 'color'),
          box([0, -d / 6, 0], [s * 0.8, d / 3, s * 0.8], 'color2'), box([0, -d / 2, 0], [s * 0.55, d / 3, s * 0.55], 'color2'), box([0, -d * 5 / 6, 0], [s * 0.3, d / 3, s * 0.3], 'color2'),
        ]
      }
      return [
        { k: 'cyl', c: [0, (h - g) / 2, 0], s: [s, h - g, s], r: 'color2', top: 1 },
        { k: 'cyl', c: [0, h - g / 2, 0], s: [s, g, s], r: 'color', top: 1 },
        { k: 'cyl', c: [0, -d / 2, 0], s: [s * 0.96, d, s * 0.96], r: 'color2', top: 0.12, rot: [Math.PI, 0, 0] },   // roca que cuelga: un cono invertido
      ]
    },
    support: (p) => [p.shape === 'square'
      ? seat([p.size, p.size], p.thick, [0, 0], 'stand')
      : { shape: 'cyl', center: [0, 0], size: [p.size, p.size], top: p.thick, use: 'stand' }],
    motion: islandMotion,
  },
}
