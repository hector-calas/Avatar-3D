import { isVisible } from './backgrounds.js'

// ─────────────────────────────────────────────────────────────────────────────
// Objetos del escenario (spec: docs/specs/OBJETOS.md). Cada tipo es una receta paramétrica de un
// catálogo, igual que las narices o las prendas: una tabla de parámetros (`params`, con la forma de
// los fondos y pisos: range / color / select / bool, `showIf`), una función `build(p)` que devuelve
// piezas primitivas y una función `support(p)` con las superficies donde podrá apoyarse el avatar
// (E4; hoy nadie las usa).
//
// Coordenadas LOCALES de las piezas: las del código (X derecha, Y arriba, Z hacia el espectador),
// con la base del objeto en Y = 0 y el centro en X = Z = 0. Una instancia en la escena lleva `x`, `y`
// en las coordenadas del escenario (X derecha, Y hacia dentro, Z arriba): X → x, Y → −z.
//
// Pieza: { k: 'box' | 'cyl' | 'sphere' | 'wedge', c: [x, y, z] centro, s: [sx, sy, sz] tamaño,
//          r: 'color' | 'color2' (papel de color), top?: razón del radio superior (cyl; 0 = cono),
//          rot?: [rx, ry, rz] en radianes }
// Superficie de apoyo: { shape: 'box' | 'cyl', center: [x, z], size: [sx, sz], top, use: 'stand' | 'sit' }
// ─────────────────────────────────────────────────────────────────────────────

export const OBJECT_CATS = {
  furniture:  { label: 'Muebles' },
  animals:    { label: 'Animales' },
  devices:    { label: 'Aparatos' },
  nature:     { label: 'Naturaleza' },
  structures: { label: 'Estructuras' },
}

export const MAX_OBJECTS = 100
export const POS_MAX = 60        // 1,5 × el piso más grande (40)
export const SCALE_MIN = 0.3
export const SCALE_MAX = 3
export const LIFT_MAX = 30

const SHAPE_LABELS = { box: 'Caja', cylinder: 'Cilindro', cone: 'Cono', sphere: 'Esfera', wedge: 'Cuña' }

export const OBJECT_TYPES = {
  block: {
    cat: 'structures', label: 'Bloque',
    colors: { color: ['Color', '#9aa4b8'] },
    params: {
      shape: { label: 'Forma', type: 'select', options: Object.keys(SHAPE_LABELS), optionLabels: SHAPE_LABELS, default: 'box' },
      sx: { label: 'Ancho', type: 'range', min: 0.2, max: 20, step: 0.1, default: 3 },
      sy: { label: 'Alto', type: 'range', min: 0.2, max: 20, step: 0.1, default: 1.5 },
      sz: { label: 'Fondo', type: 'range', min: 0.2, max: 20, step: 0.1, default: 3 },
    },
    build: (p) => {
      const c = [0, p.sy / 2, 0], s = [p.sx, p.sy, p.sz]
      if (p.shape === 'cylinder') return [{ k: 'cyl', c, s, r: 'color' }]
      if (p.shape === 'cone') return [{ k: 'cyl', c, s, top: 0, r: 'color' }]
      if (p.shape === 'sphere') return [{ k: 'sphere', c, s, r: 'color' }]
      if (p.shape === 'wedge') return [{ k: 'wedge', c, s, r: 'color' }]
      return [{ k: 'box', c, s, r: 'color' }]
    },
    // la cara superior solo es plana en la caja y el cilindro
    support: (p) => (p.shape === 'box' || p.shape === 'cylinder'
      ? [{ shape: p.shape === 'box' ? 'box' : 'cyl', center: [0, 0], size: [p.sx, p.sz], top: p.sy, use: 'stand' }]
      : []),
  },

  bench: {
    cat: 'furniture', label: 'Banco',
    colors: { color: ['Asiento', '#8a6a3f'], color2: ['Patas', '#3b2f25'] },
    params: {
      length: { label: 'Largo', type: 'range', min: 2.5, max: 10, step: 0.1, default: 5 },
      depth:  { label: 'Fondo', type: 'range', min: 1, max: 3, step: 0.05, default: 1.6 },
      height: { label: 'Altura del asiento', type: 'range', min: 0.8, max: 2.4, step: 0.05, default: 1.4 },
      back:   { label: 'Con respaldo', type: 'bool', default: false },
      backH:  { label: 'Alto del respaldo', type: 'range', min: 0.8, max: 3, step: 0.05, default: 1.8, showIf: { back: ['true'] } },
    },
    build: (p) => {
      const t = 0.18                                   // grosor del asiento
      const parts = [{ k: 'box', c: [0, p.height - t / 2, 0], s: [p.length, t, p.depth], r: 'color' }]
      for (const sx of [-1, 1]) {                      // dos costados macizos en lugar de cuatro patas
        parts.push({ k: 'box', c: [sx * (p.length / 2 - 0.25), (p.height - t) / 2, 0], s: [0.3, p.height - t, p.depth * 0.85], r: 'color2' })
      }
      if (p.back) parts.push({ k: 'box', c: [0, p.height + p.backH / 2, -p.depth / 2 + 0.1], s: [p.length, p.backH, 0.2], r: 'color' })
      return parts
    },
    support: (p) => [{ shape: 'box', center: [0, 0], size: [p.length, p.depth], top: p.height, use: 'sit' }],
  },
}

// ── Parámetros ───────────────────────────────────────────────────────────────

const HEX = /^#[0-9a-f]{6}$/i
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export const typeDefaults = (id) => Object.fromEntries(Object.entries(OBJECT_TYPES[id].params).map(([k, d]) => [k, d.default]))
export const hasParams = (id) => Object.keys(OBJECT_TYPES[id].params).length > 0

/** Recorta y completa los parámetros de un tipo (protege frente a JSON ajeno). */
function sanitizeTypeParams(id, p) {
  const src = p && typeof p === 'object' ? p : {}
  const out = {}
  for (const [k, d] of Object.entries(OBJECT_TYPES[id].params)) {
    const v = src[k]
    if (d.type === 'range') out[k] = typeof v === 'number' && Number.isFinite(v) ? clamp(v, d.min, d.max) : d.default
    else if (d.type === 'bool') out[k] = typeof v === 'boolean' ? v : d.default
    else if (d.type === 'select') out[k] = d.options.includes(String(v)) ? String(v) : d.default
    else out[k] = typeof v === 'string' && HEX.test(v) ? v : d.default
  }
  return out
}

/** Siguiente identificador libre: o1, o2… */
function nextId(list) {
  let n = 0
  for (const o of list) { const m = /^o(\d+)$/.exec(o.id); if (m) n = Math.max(n, +m[1]) }
  return 'o' + (n + 1)
}

/** Objeto nuevo de un tipo, con sitio libre junto al avatar (que está en el centro). */
export function createObject(typeId, list) {
  const t = OBJECT_TYPES[typeId], n = list.length
  return {
    id: nextId(list), type: typeId, visible: true,
    x: n % 2 ? -7 : 7, y: -(Math.floor(n / 2) % 4) * 3,
    lift: 0, yaw: 0, scale: 1,
    color: t.colors.color[1], color2: t.colors.color2?.[1] ?? '#ffffff',
    params: typeDefaults(typeId),
  }
}

/** Copia de un objeto, desplazada para que no quede encima. */
export function cloneObject(o, list) {
  return { ...o, id: nextId(list), x: clamp(o.x + 2, -POS_MAX, POS_MAX), params: { ...o.params } }
}

/** Valida una lista de objetos de un archivo: lo desconocido se descarta o se corrige, nunca rompe la escena. */
export function sanitizeObjects(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const o of list.slice(0, MAX_OBJECTS)) {
    if (!o || typeof o !== 'object' || !(o.type in OBJECT_TYPES)) continue
    const t = OBJECT_TYPES[o.type], num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
    const id = typeof o.id === 'string' && /^o\d+$/.test(o.id) && !out.some((q) => q.id === o.id) ? o.id : nextId(out)
    out.push({
      id, type: o.type, visible: o.visible !== false,
      x: clamp(num(o.x, 0), -POS_MAX, POS_MAX), y: clamp(num(o.y, 0), -POS_MAX, POS_MAX),
      lift: clamp(num(o.lift, 0), 0, LIFT_MAX),
      yaw: ((((num(o.yaw, 0) % 360) + 540) % 360) - 180),
      scale: clamp(num(o.scale, 1), SCALE_MIN, SCALE_MAX),
      color: typeof o.color === 'string' && HEX.test(o.color) ? o.color : t.colors.color[1],
      color2: typeof o.color2 === 'string' && HEX.test(o.color2) ? o.color2 : (t.colors.color2?.[1] ?? '#ffffff'),
      params: sanitizeTypeParams(o.type, o.params),
    })
  }
  return out
}

export { isVisible }
