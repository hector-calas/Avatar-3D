import { isVisible } from './backgrounds.js'
import { FURNITURE } from './objectTypes/furniture.js'
import { STRUCTURES } from './objectTypes/structures.js'
import { NATURE } from './objectTypes/nature.js'
import { DEVICES } from './objectTypes/devices.js'
import { ANIMALS } from './objectTypes/animals.js'
import { VEHICLES } from './objectTypes/vehicles.js'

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
//          r: 'color' | 'color2' | 'color3' (papel de color), top?: razón del radio superior (cyl; 0 = cono),
//          rot?: [rx, ry, rz] en radianes }
// Superficie de apoyo: { shape: 'box' | 'cyl', center: [x, z], size: [sx, sz], top, use: 'stand' | 'sit' }
// ─────────────────────────────────────────────────────────────────────────────

export const OBJECT_CATS = {
  furniture:  { label: 'Muebles' },
  animals:    { label: 'Animales' },
  devices:    { label: 'Aparatos' },
  nature:     { label: 'Naturaleza' },
  structures: { label: 'Estructuras' },
  vehicles:   { label: 'Vehículos' },
}

export const MAX_OBJECTS = 100
export const POS_MAX = 60        // 1,5 × el piso más grande (40)
export const SCALE_MIN = 0.3
export const SCALE_MAX = 3
export const LIFT_MAX = 30

// Catálogo completo (O1, O2). El orden de las claves es el de los botones.
export const OBJECT_TYPES = { ...FURNITURE, ...STRUCTURES, ...NATURE, ...DEVICES, ...ANIMALS, ...VEHICLES }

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
    color: t.colors.color[1], color2: t.colors.color2?.[1] ?? '#ffffff', color3: t.colors.color3?.[1] ?? '#ffffff',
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
      color3: typeof o.color3 === 'string' && HEX.test(o.color3) ? o.color3 : (t.colors.color3?.[1] ?? '#ffffff'),
      params: sanitizeTypeParams(o.type, o.params),
    })
  }
  return out
}

export { isVisible }
