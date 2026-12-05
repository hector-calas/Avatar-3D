// Ayudas para escribir recetas de objetos (ver ../objects.js): piezas y superficies de apoyo.
export const box = (c, s, r = 'color') => ({ k: 'box', c, s, r })
export const cyl = (c, s, r = 'color', top = 1) => ({ k: 'cyl', c, s, r, top })
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const range = (label, min, max, step, def, extra = {}) => ({ label, type: 'range', min, max, step, default: def, ...extra })
export const bool = (label, def, extra = {}) => ({ label, type: 'bool', default: def, ...extra })
export const select = (label, options, optionLabels, def, extra = {}) => ({ label, type: 'select', options, optionLabels, default: def, ...extra })
export const seat = (size, top, center = [0, 0], use = 'sit') => ({ shape: 'box', center, size, top, use })
/** Generador pseudoaleatorio con semilla (mulberry32): mismo resultado siempre para la misma semilla. */
export function rand(seed) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const ball = (c, s, r = 'color') => ({ k: 'sphere', c, s, r })
export const cone = (c, s, r = 'color') => ({ k: 'cyl', c, s, r, top: 0 })
/** Todas las piezas a escala `k` (posición y tamaño); los giros no cambian. */
export const scaled = (parts, k) => (k === 1 ? parts : parts.map((q) => ({ ...q, c: q.c.map((v) => v * k), s: q.s.map((v) => v * k) })))
/** Llama animada (cono sin sombreado que respira) y humo (bolas que suben). Solo los dibuja SceneObjects.jsx. */
export const flame = (c, s, r = '#ffb23a', ph = 0, amp = 0.22, speed = 9) => ({ k: 'cyl', c, s, r, top: 0, u: true, fl: { speed, amp, ph } })
export const smoke = (c, s, n = 6, r = '#8a8a8e') => ({ k: 'smoke', c, s, n, r })
/** Superficie de agua con olas (la dibuja SceneObjects.jsx). `amp` es la altura de las olas y `k` su frecuencia. */
export const water = (c, w, d, r = 'color', { amp = 0.08, fq = 1.2, speed = 1, flow = [1, 0], op = 0.85 } = {}) => ({ k: 'water', c, s: [w, 1, d], r, amp, fq, speed, flow, op })
