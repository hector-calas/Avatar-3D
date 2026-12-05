import { TOPS, BOTTOMS, SHOES } from './clothes.js'
import { createObject, OBJECT_TYPES } from './objects.js'
import { rand } from './objectTypes/shared.js'

// Ayudas de las acciones del guion (src/script.js) que no tocan el estado de la aplicación:
// ropa al azar, anillos de objetos y de avatares. La aplicación las usa en App.jsx (`runCue`).

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

/** Color hex a partir de matiz (0–360), saturación y luminosidad (0–1). */
function hsl(h, s, l) {
  const a = s * Math.min(l, 1 - l)
  const f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
}

/** Un conjunto de ropa al azar: prendas del catálogo con colores vivos que combinan. */
export function randomOutfit() {
  const h = Math.random() * 360
  return {
    topWear: pick(Object.keys(TOPS).filter((k) => k !== 'none')),
    bottomWear: pick(Object.keys(BOTTOMS).filter((k) => k !== 'none')),
    shoes: pick(Object.keys(SHOES)),
    beltOn: Math.random() < 0.2,
    clothColor: hsl(h, 0.55 + Math.random() * 0.35, 0.42 + Math.random() * 0.18),
    pantsColor: hsl((h + 150 + Math.random() * 60) % 360, 0.3 + Math.random() * 0.4, 0.2 + Math.random() * 0.25),
    shoeColor: hsl(Math.random() * 360, 0.2 + Math.random() * 0.5, 0.15 + Math.random() * 0.4),
    beltColor: hsl(Math.random() * 360, 0.4, 0.2),
    garmentP: {},   // sin ajustes de sastrería heredados
  }
}

/** Posiciones en anillo alrededor de (cx, cy): n puntos a distancia `radius`, con el ángulo en grados. */
export function ringSlots(n, radius, cx = 0, cy = 0, offsetDeg = 0) {
  return Array.from({ length: n }, (_, k) => {
    const deg = offsetDeg + (360 * k) / n, r = (deg * Math.PI) / 180
    return { x: cx + Math.cos(r) * radius, y: cy + Math.sin(r) * radius, deg }
  })
}

/**
 * Objetos en anillo: `types` (ids del catálogo) repartidos de forma determinista según `seed`.
 * Devuelve la lista de objetos del escenario (ver objects.js), mirando hacia fuera.
 */
export function ringObjects({ types, n = 8, radius = 10, scale = 1, seed = 1, cx = 0, cy = 0 }) {
  const ids = (types ?? []).filter((t) => t in OBJECT_TYPES)
  if (!ids.length) return []
  const r = rand(seed || 1)
  const list = []
  ringSlots(Math.max(0, Math.min(60, n)), radius, cx, cy, r() * 360).forEach((s, k) => {
    const o = createObject(ids[Math.floor(r() * ids.length)], list)
    list.push({ ...o, x: s.x, y: s.y, yaw: ((s.deg + 90 + 540) % 360) - 180, scale: scale * (0.8 + r() * 0.5) })
  })
  return list
}

const jit = (base, spread, min, max) => Math.min(max, Math.max(min, base + (Math.random() * 2 - 1) * spread))

/** Proporciones del cuerpo al azar, alrededor de las de fábrica (hombros, cadera, tronco, cuello, extremidades). */
export function randomBody() {
  return {
    bodyType: jit(0.4, 0.35, 0.02, 0.98), shoulderW: jit(0.75, 0.2, 0.5, 1.05), hipW: jit(0.65, 0.16, 0.45, 0.9),
    torsoLen: jit(0.85, 0.15, 0.65, 1.05), neckLen: jit(0.22, 0.1, 0.1, 0.4),
    upperArmLen: jit(0.9, 0.12, 0.7, 1.1), forearmLen: jit(0.8, 0.12, 0.6, 1.0),
    thighLen: jit(1.5, 0.25, 1.15, 1.85), shinLen: jit(1.3, 0.22, 1.0, 1.6),
    glutSize: jit(0.2, 0.25, 0, 0.7), bellySize: Math.random() < 0.3 ? jit(0.3, 0.2, 0, 0.7) : 0,
  }
}
