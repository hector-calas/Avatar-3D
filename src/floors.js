// ─────────────────────────────────────────────────────────────────────────────
// Catálogo de pisos (spec: docs/derecha/mundo/entorno.md §3.1).
//
// Igual que los fondos paramétricos: cada tipo es una entrada de FLOOR_TYPES con su tabla de
// parámetros, y el panel se genera de esa tabla. Un tipo nuevo = una entrada con `params`,
// `period` (tamaño en unidades del escenario de una repetición de la textura) y `draw`
// (dibuja esa repetición en un canvas, de forma que encaje consigo misma sin costuras).
// Tipos de parámetro: range, color, select, bool (ver backgrounds.js); `showIf` como allí.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three'
import { isVisible } from './backgrounds.js'

/** Parámetros que acepta todo piso (forma y tamaño del suelo, no de la textura). */
export const FLOOR_COMMON = {
  size:      { label: 'Tamaño (radio)', type: 'range', min: 8, max: 40, step: 1, default: 25 },
  shape:     { label: 'Forma', type: 'select', options: ['disc', 'square'], optionLabels: { disc: 'Disco', square: 'Cuadrado' }, default: 'disc' },
  edge:      { label: 'Borde', type: 'select', options: ['fade', 'cut', 'island'], optionLabels: { fade: 'Difuminado (bruma)', cut: 'Cortado', island: 'Isla (con roca)' }, default: 'fade' },
  rock:      { label: 'Color de la roca', type: 'color', default: '#7d6e60', showIf: { edge: ['island'] } },
  depth:     { label: 'Profundidad de la roca', type: 'range', min: 2, max: 30, step: 0.5, default: 10, showIf: { edge: ['island'] } },
  thick:     { label: 'Grosor de la losa', type: 'range', min: 0.3, max: 3, step: 0.1, default: 1, showIf: { edge: ['island'] } },
  roughness: { label: 'Aspereza', type: 'range', min: 0.1, max: 1, step: 0.01, default: 0.9 },
  shadow:    { label: 'Sombra', type: 'range', min: 0, max: 1, step: 0.01, default: 0.6 },
}

// ── utilidades de dibujo ─────────────────────────────────────────────────────
export function rng(seed) {   // mulberry32
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const mix = (c1, c2, t) => new THREE.Color(c1).lerp(new THREE.Color(c2), t).getStyle()
export const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getStyle()
/** Dibuja `fn(dx, dy)` también desplazada ±W para que lo que sale por un borde entre por el opuesto. */
function wrapped(ctx, W, H, fn) { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) fn(dx, dy) }

/** Ruido de valor periódico (encaja al repetirse). */
function tileNoise(n, seed, octaves, W) {
  const r = rng(seed)
  const grids = Array.from({ length: octaves }, (_, o) => { const g = n * 2 ** o; return { g, v: Float32Array.from({ length: g * g }, () => r()) } })
  const S = (t) => t * t * (3 - 2 * t)
  return (x, y) => {   // x, y en [0, 1)
    let sum = 0, amp = 1, tot = 0
    for (const { g, v } of grids) {
      const fx = x * g, fy = y * g, ix = Math.floor(fx), iy = Math.floor(fy), tx = S(fx - ix), ty = S(fy - iy)
      const a = v[(iy % g) * g + (ix % g)], b = v[(iy % g) * g + ((ix + 1) % g)]
      const c = v[((iy + 1) % g) * g + (ix % g)], d = v[((iy + 1) % g) * g + ((ix + 1) % g)]
      sum += amp * (a + (b - a) * tx + (c - a + (d - c - b + a) * tx) * ty) ; tot += amp; amp *= 0.5
    }
    return sum / tot
  }
}

export const FLOOR_TYPES = {
  plain: {
    label: 'Liso',
    params: { color: { label: 'Color', type: 'color', default: '#5b6784' } },
    period: () => null,   // sin textura
  },

  checker: {
    label: 'Tablero',
    params: {
      color:  { label: 'Color A', type: 'color', default: '#e8e8e8' },
      color2: { label: 'Color B', type: 'color', default: '#2d3142' },
      tile:   { label: 'Lado de la casilla', type: 'range', min: 0.5, max: 6, step: 0.1, default: 2 },
    },
    period: (p) => [p.tile * 2, p.tile * 2],
    draw(ctx, W, H, p) {
      ctx.fillStyle = p.color; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = p.color2; ctx.fillRect(W / 2, 0, W / 2, H / 2); ctx.fillRect(0, H / 2, W / 2, H / 2)
    },
  },

  boards: {
    label: 'Tablas de madera',
    params: {
      color:    { label: 'Madera A', type: 'color', default: '#b98a5a' },
      color2:   { label: 'Madera B', type: 'color', default: '#8b5e3c' },
      boardW:   { label: 'Ancho de tabla', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.9 },
      boardL:   { label: 'Largo de tabla', type: 'range', min: 2, max: 12, step: 0.1, default: 5 },
      gap:      { label: 'Junta', type: 'range', min: 0, max: 0.15, step: 0.005, default: 0.04 },
      grain:    { label: 'Veta', type: 'range', min: 0, max: 1, step: 0.01, default: 0.45 },
      seed:     { label: 'Variación', type: 'range', min: 1, max: 99, step: 1, default: 7 },
    },
    period: (p) => [p.boardL * 2, p.boardW * 8],
    draw(ctx, W, H, p) {
      const R = rng(p.seed), rows = 8, rh = H / rows, bl = W / 2
      ctx.fillStyle = shade(p.color2, 0.45); ctx.fillRect(0, 0, W, H)
      const gap = Math.max(1, (p.gap / (p.boardW * rows)) * H)
      for (let r = 0; r < rows; r++) {
        const off = R() * bl
        for (let b = 0; b < 2; b++) {
          const x0 = b * bl + off, y0 = r * rh, col = mix(p.color, p.color2, R()), gseed = R()
          wrapped(ctx, W, H, (dx, dy) => {
            ctx.fillStyle = col; ctx.fillRect(x0 + dx, y0 + dy + gap / 2, bl - gap, rh - gap)
            ctx.strokeStyle = `rgba(40,20,5,${0.35 * p.grain})`; ctx.lineWidth = 1
            for (let k = 0; k < 7; k++) {
              const yy = y0 + dy + gap + ((k + gseed * 3) % 7) / 7 * (rh - 2 * gap) + 1
              ctx.beginPath(); ctx.moveTo(x0 + dx, yy)
              ctx.bezierCurveTo(x0 + dx + bl * 0.3, yy + (gseed - 0.5) * 6, x0 + dx + bl * 0.6, yy - (gseed - 0.5) * 6, x0 + dx + bl - gap, yy); ctx.stroke()
            }
          })
        }
      }
    },
  },

  tiles: {
    label: 'Baldosas',
    params: {
      color:    { label: 'Baldosa', type: 'color', default: '#d8d4cc' },
      grout:    { label: 'Junta (color)', type: 'color', default: '#8b8780' },
      tile:     { label: 'Lado de la baldosa', type: 'range', min: 0.5, max: 5, step: 0.1, default: 1.6 },
      groutW:   { label: 'Ancho de la junta', type: 'range', min: 0, max: 0.2, step: 0.005, default: 0.05 },
      variance: { label: 'Variación de tono', type: 'range', min: 0, max: 0.4, step: 0.01, default: 0.12 },
      bond:     { label: 'Trabadas (a medio)', type: 'bool', default: false },
      seed:     { label: 'Variación', type: 'range', min: 1, max: 99, step: 1, default: 3 },
    },
    period: (p) => [p.tile * 4, p.tile * 4],
    draw(ctx, W, H, p) {
      const R = rng(p.seed), n = 4, cw = W / n, g = Math.max(0.5, (p.groutW / (p.tile * n)) * W)
      ctx.fillStyle = p.grout; ctx.fillRect(0, 0, W, H)
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const x = c * cw + (p.bond && r % 2 ? cw / 2 : 0), y = r * cw, col = shade(p.color, 1 + (R() - 0.5) * 2 * p.variance)
        wrapped(ctx, W, H, (dx, dy) => { ctx.fillStyle = col; ctx.fillRect(x + dx + g / 2, y + dy + g / 2, cw - g, cw - g) })
      }
    },
  },

  tatami: {
    label: 'Tatami',
    params: {
      color:  { label: 'Junco', type: 'color', default: '#b5ae74' },
      border: { label: 'Cenefa', type: 'color', default: '#5c5a3c' },
      mat:    { label: 'Ancho del tatami', type: 'range', min: 0.8, max: 4, step: 0.05, default: 1.6 },
      seed:   { label: 'Variación', type: 'range', min: 1, max: 99, step: 1, default: 5 },
    },
    period: (p) => [p.mat * 4, p.mat * 4],
    draw(ctx, W, H, p) {
      const R = rng(p.seed), s = W / 4   // un tatami mide 2s × s; 4 por bloque de 2×2 s alternando la orientación
      ctx.fillStyle = p.border; ctx.fillRect(0, 0, W, H)
      const mat = (x, y, w, h) => {
        const col = shade(p.color, 0.93 + R() * 0.14), horiz = w > h
        ctx.fillStyle = col; ctx.fillRect(x + 0.5, y + 0.5, w - 1, h - 1)
        ctx.strokeStyle = 'rgba(70,60,30,0.28)'; ctx.lineWidth = 1
        for (let k = 3; k < (horiz ? h : w) - 3; k += 4) {   // trama del junco
          ctx.beginPath()
          if (horiz) { ctx.moveTo(x + 3, y + k); ctx.lineTo(x + w - 3, y + k) } else { ctx.moveTo(x + k, y + 3); ctx.lineTo(x + k, y + h - 3) }
          ctx.stroke()
        }
        ctx.fillStyle = p.border   // cenefa en los lados largos
        const e = Math.max(2, s * 0.045)
        if (horiz) { ctx.fillRect(x, y, w, e); ctx.fillRect(x, y + h - e, w, e) } else { ctx.fillRect(x, y, e, h); ctx.fillRect(x + w - e, y, e, h) }
      }
      for (let by = 0; by < 2; by++) for (let bx = 0; bx < 2; bx++) {
        const x = bx * 2 * s, y = by * 2 * s
        if ((bx + by) % 2 === 0) { mat(x, y, 2 * s, s); mat(x, y + s, 2 * s, s) } else { mat(x, y, s, 2 * s); mat(x + s, y, s, 2 * s) }
      }
    },
  },

  terrain: {
    label: 'Terreno (ruido)',
    params: {
      color:    { label: 'Color A', type: 'color', default: '#4f7a3a' },
      color2:   { label: 'Color B', type: 'color', default: '#35592a' },
      grain:    { label: 'Tamaño de las manchas', type: 'range', min: 1, max: 8, step: 1, default: 6 },
      detail:   { label: 'Detalle fino', type: 'range', min: 1, max: 4, step: 1, default: 4 },
      contrast: { label: 'Contraste', type: 'range', min: 0, max: 1, step: 0.01, default: 0.6 },
      scale:    { label: 'Tamaño de la repetición', type: 'range', min: 4, max: 30, step: 1, default: 9 },
      seed:     { label: 'Variación', type: 'range', min: 1, max: 99, step: 1, default: 11 },
    },
    period: (p) => [p.scale, p.scale],
    draw(ctx, W, H, p) {
      const f = tileNoise(p.grain, p.seed, p.detail, W)
      const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
      const img = ctx.createImageData(W, H), c1 = hex(p.color), c2 = hex(p.color2)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = Math.min(1, Math.max(0, 0.5 + (f(x / W, y / H) - 0.5) * (0.5 + p.contrast * 2.5)))
        const i = (y * W + x) * 4
        for (let k = 0; k < 3; k++) img.data[i + k] = c1[k] + (c2[k] - c1[k]) * v
        img.data[i + 3] = 255
      }
      ctx.putImageData(img, 0, 0)
    },
  },

  grid: {
    label: 'Rejilla',
    params: {
      color:  { label: 'Fondo', type: 'color', default: '#1f2433' },
      color2: { label: 'Línea', type: 'color', default: '#6d7aa8' },
      tile:   { label: 'Separación', type: 'range', min: 0.5, max: 4, step: 0.1, default: 1 },
      lineW:  { label: 'Grosor de línea', type: 'range', min: 0.01, max: 0.15, step: 0.005, default: 0.03 },
      major:  { label: 'Línea gruesa cada', type: 'range', min: 2, max: 10, step: 1, default: 5 },
    },
    period: (p) => [p.tile * p.major, p.tile * p.major],
    draw(ctx, W, H, p) {
      ctx.fillStyle = p.color; ctx.fillRect(0, 0, W, H)
      const n = p.major, cell = W / n, w = Math.max(1, (p.lineW / (p.tile * n)) * W)
      ctx.fillStyle = p.color2
      for (let k = 0; k < n; k++) {
        const t = k === 0 ? w * 2.2 : w
        wrapped(ctx, W, H, (dx, dy) => { ctx.fillRect(k * cell - t / 2 + dx, dy, t, H); ctx.fillRect(dx, k * cell - t / 2 + dy, W, t) })
      }
    },
  },
}

/** Parámetros completos de un tipo (comunes + propios). */
export const floorDefs = (type) => ({ ...FLOOR_COMMON, ...(FLOOR_TYPES[type]?.params ?? {}) })
export const defaultFloorParams = (type) => Object.fromEntries(Object.entries(floorDefs(type)).map(([k, d]) => [k, d.default]))
export const defaultFloor = (type = 'plain') => ({ v: 1, type, params: defaultFloorParams(type) })

/** Recorta y completa unos parámetros según la tabla (protege frente a JSON ajeno). */
export function sanitizeFloor(f) {
  const type = f && f.type in FLOOR_TYPES ? f.type : 'plain'
  const out = {}
  for (const [k, d] of Object.entries(floorDefs(type))) {
    const v = f?.params?.[k]
    if (d.type === 'range') out[k] = typeof v === 'number' ? Math.min(d.max, Math.max(d.min, v)) : d.default
    else if (d.type === 'bool') out[k] = typeof v === 'boolean' ? v : d.default
    else if (d.type === 'select') out[k] = d.options.includes(String(v)) ? String(v) : d.default
    else if (d.type === 'color') out[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d.default
  }
  return { v: 1, type, params: out }
}
export { isVisible }

/** Puntos de partida: cada uno es un tipo con parámetros concretos. */
export const FLOOR_PRESETS = {
  'Madera clara': { type: 'boards', params: {} },
  'Madera oscura': { type: 'boards', params: { color: '#6b4426', color2: '#46301b', boardW: 1.1, grain: 0.6, seed: 21 } },
  'Tatami': { type: 'tatami', params: {} },
  'Césped': { type: 'terrain', params: {} },
  'Arena': { type: 'terrain', params: { color: '#d9c48f', color2: '#c2a96f', grain: 5, detail: 4, contrast: 0.35, seed: 4 } },
  'Tierra': { type: 'terrain', params: { color: '#7a5a3c', color2: '#523a25', grain: 4, detail: 4, contrast: 0.8, seed: 17 } },
  'Hormigón': { type: 'terrain', params: { color: '#8c8c8c', color2: '#6f6f6f', grain: 6, detail: 4, contrast: 0.3, scale: 8, seed: 9 } },
  'Baldosa blanca': { type: 'tiles', params: {} },
  'Losas oscuras': { type: 'tiles', params: { color: '#3b3f4a', grout: '#1c1e25', tile: 2.4, groutW: 0.07, variance: 0.18, bond: true } },
  'Tablero': { type: 'checker', params: {} },
  'Rejilla': { type: 'grid', params: {} },
  'Liso azulado': { type: 'plain', params: {} },
}

/** Textura repetible del piso (o null si el tipo es liso). `W×H` en píxeles; `repeat` es cuántas veces cubre el suelo. */
export function makeFloorTexture(floor, W = 1024) {
  const t = FLOOR_TYPES[floor.type]
  const period = t?.period(floor.params)
  if (!period) return null
  const H = W
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')
  t.draw(ctx, W, H, floor.params)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  const span = floor.params.size * 2
  tex.repeat.set(span / period[0], span / period[1])
  return tex
}
