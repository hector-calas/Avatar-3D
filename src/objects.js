import { isVisible } from './backgrounds.js'
import { serializeActor, parseActor } from './state/castFile.js'
import { FURNITURE } from './objectTypes/furniture.js'
import { STRUCTURES } from './objectTypes/structures.js'
import { NATURE } from './objectTypes/nature.js'
import { DEVICES } from './objectTypes/devices.js'
import { ANIMALS } from './objectTypes/animals.js'
import { VEHICLES } from './objectTypes/vehicles.js'
import { FLOATING } from './objectTypes/floating.js'
import { CURVED } from './objectTypes/curved.js'

// ─────────────────────────────────────────────────────────────────────────────
// Objetos del escenario (spec: docs/derecha/mundo/objetos.md). Cada tipo es una receta paramétrica de un
// catálogo, igual que las narices o las prendas: una tabla de parámetros (`params`, con la forma de
// los fondos y pisos: range / color / select / bool, `showIf`), una función `build(p)` que devuelve
// piezas primitivas y una función `support(p)` con las superficies donde podrá apoyarse el avatar
// (E4; hoy nadie las usa).
//
// Coordenadas LOCALES de las piezas: las del código (X derecha, Y arriba, Z hacia el espectador),
// con la base del objeto en Y = 0 y el centro en X = Z = 0. Una instancia en la escena lleva `x`, `y`
// en las coordenadas del escenario (X derecha, Y hacia dentro, Z arriba): X → x, Y → −z.
//
// Pieza: { k: 'box' | 'cyl' | 'sphere' | 'wedge' | 'lathe' (perfil `pts` + `key` + `seg`, objectTypes/curved.js), c: [x, y, z] centro, s: [sx, sy, sz] tamaño,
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
  floating:   { label: 'Flotantes' },
}

export const MAX_OBJECTS = 100
export const POS_MAX = 60        // 1,5 × el piso más grande (40)
export const SCALE_MIN = 0.3
export const SCALE_MAX = 3
export const LIFT_MAX = 30

// Catálogo completo (O1, O2). El orden de las claves es el de los botones.
export const OBJECT_TYPES = { ...FURNITURE, ...STRUCTURES, ...NATURE, ...DEVICES, ...ANIMALS, ...VEHICLES, ...FLOATING, ...CURVED }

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
export function nextId(list) {
  let n = 0
  for (const o of list) { const m = /^o(\d+)$/.exec(o.id); if (m) n = Math.max(n, +m[1]) }
  return 'o' + (n + 1)
}

/** Objeto nuevo de un tipo, con sitio libre junto al avatar (que está en el centro). */
export function createObject(typeId, list, floorSize = 0) {
  const t = OBJECT_TYPES[typeId], n = list.length
  let x = n % 2 ? -7 : 7, y = -(Math.floor(n / 2) % 4) * 3
  if (t.motion && floorSize) {   // lo que flota nace sobre el vacío: fuera del piso (con holgura para el cuadrado) y de su propia trayectoria
    const p = typeDefaults(typeId), k = list.filter((o) => OBJECT_TYPES[o.type]?.motion).length
    const d = Math.min(40, floorSize * 1.42 + p.size / 2 + (p.travel ?? 0) + 1), ang = k * 2.4 + 1.2
    x = Math.round(d * Math.cos(ang) * 2) / 2; y = Math.round(d * Math.sin(ang) * 2) / 2
  }
  return {
    id: nextId(list), type: typeId, visible: true, x, y,
    lift: t.defaultLift ?? 0, yaw: 0, scale: 1,   // defaultLift: lo que flota por defecto (la isla flotante)
    color: t.colors.color[1], color2: t.colors.color2?.[1] ?? '#ffffff', color3: t.colors.color3?.[1] ?? '#ffffff',
    params: typeDefaults(typeId),
  }
}

/**
 * Lo que flota (las islas) vive sobre el vacío: su losa no puede quedar sobre el piso. Si el objeto `o` (con su tamaño, su escala y
 * su centro) pisa el piso (disco de radio `floorSize` o cuadrado de semilado `floorSize`), se aparta en línea recta hasta que el borde
 * de la losa toque el del piso. Es una zona prohibida: la ficha, la tecla G y «añadir» pasan por aquí (agrandar el piso después no la reaplica). No cuenta la
 * trayectoria (una isla móvil puede cruzar el piso al moverse). Los demás objetos no se tocan.
 */
export function keepOffFloor(o, floorSize, shape = 'disc') {
  if (!OBJECT_TYPES[o.type]?.motion || !floorSize) return o
  const half = ((o.params.size ?? 0) / 2) * o.scale * (o.params.shape === 'square' ? 1.42 : 1), need = floorSize + half + 0.2
  let { x, y } = o
  if (shape === 'square') {
    const m = Math.max(Math.abs(x), Math.abs(y))
    if (m >= need) return o
    if (Math.abs(x) >= Math.abs(y)) x = (x < 0 ? -1 : 1) * need; else y = (y < 0 ? -1 : 1) * need
  } else {
    const d = Math.hypot(x, y)
    if (d >= need) return o
    const ux = d > 1e-6 ? x / d : 1, uy = d > 1e-6 ? y / d : 0
    x = ux * need; y = uy * need
  }
  return { ...o, x: clamp(Math.round(x * 10) / 10, -POS_MAX, POS_MAX), y: clamp(Math.round(y * 10) / 10, -POS_MAX, POS_MAX) }
}

/** Copia de un objeto, desplazada para que no quede encima. */
export function cloneObject(o, list) {
  return { ...o, id: nextId(list), x: clamp(o.x + 2, -POS_MAX, POS_MAX), params: { ...o.params } }
}

// ── Piezas (grupos guardables) ───────────────────────────────────────────────
// Una pieza es un objeto del escenario (tipo 'piece') que contiene otros objetos con coordenadas
// relativas a ella: cuenta como 1 en el tope, se mueve, gira y escala como un todo y se guarda en un
// .json para usarla en otras escenas. No se anidan (una pieza dentro de otra se aplana al agrupar).

export const PIECE = 'piece'
export const MAX_PIECE_ITEMS = 300
export const isPiece = (o) => !!o && o.type === PIECE && !!o.piece

// ── Estatuas (avatar congelado) ──────────────────────────────────────────────
// Una estatua es un objeto del escenario (tipo 'statue') que lleva dentro un avatar completo con su postura y
// su cara fijas (`statue.actor`: el mismo objeto que el archivo de un avatar). Se dibuja con el mismo código
// del avatar (SceneObjects.jsx) pero sin parpadeo, habla ni caminar; cuenta como 1 objeto y no se agrupa en piezas.

export const STATUE = 'statue'
export const isStatue = (o) => !!o && o.type === STATUE && !!o.statue

/** Estatua nueva con el avatar `actor` ({ name, a, emo }) en (x, y) del escenario y girada `yaw` grados. */
export function makeStatue(list, actor, x, y, yaw) {
  const a = { ...actor.a, walking: false, waving: false, wavingLeft: false }
  return {
    id: nextId(list), type: STATUE, visible: true, x: clamp(x, -POS_MAX, POS_MAX), y: clamp(y, -POS_MAX, POS_MAX), lift: 0, yaw, scale: 1,
    color: '#ffffff', color2: '#ffffff', color3: '#ffffff', params: {}, statue: { actor: serializeActor({ name: actor.name, a, emo: actor.emo }) },
  }
}

/** Un objeto `c` (en el sistema de la pieza `p`) puesto en el sistema del escenario. */
const placeIn = (p, c) => {
  const th = (p.yaw * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th), s = p.scale
  return {
    ...c, x: p.x + s * (c.x * cs - c.y * sn), y: p.y + s * (c.x * sn + c.y * cs), lift: p.lift + s * c.lift,
    yaw: c.yaw + p.yaw, scale: c.scale * s, visible: p.visible && c.visible,
  }
}

/** La lista con cada pieza sustituida por sus objetos, ya en coordenadas del escenario (para luces y apoyo). */
export function expandObjects(list) {
  const out = []
  for (const o of list ?? []) {
    if (isPiece(o)) for (const c of o.piece.items) out.push(placeIn(o, c))
    else out.push(o)
  }
  return out
}

/** Pieza nueva con los objetos de `list` cuyos ids están en `ids` (centrada en ellos y apoyada en su base). */
export function makePiece(list, ids, name) {
  const src = expandObjects(list.filter((o) => ids.includes(o.id) && !isStatue(o) && !OBJECT_TYPES[o.type]?.motion))   // ni las estatuas ni lo que se mueve solo (islas) se agrupan
  if (!src.length) return null
  const xs = src.map((o) => o.x), ys = src.map((o) => o.y)
  const ox = Math.round(((Math.min(...xs) + Math.max(...xs)) / 2) * 10) / 10, oy = Math.round(((Math.min(...ys) + Math.max(...ys)) / 2) * 10) / 10
  const base = Math.min(...src.map((o) => o.lift))
  const items = src.slice(0, MAX_PIECE_ITEMS).map((o, k) => ({
    id: 'o' + (k + 1), type: o.type, visible: o.visible, x: o.x - ox, y: o.y - oy, lift: o.lift - base, yaw: o.yaw, scale: o.scale,
    color: o.color, color2: o.color2, color3: o.color3, params: { ...o.params },
  }))
  return {
    id: nextId(list), type: PIECE, visible: true, x: ox, y: oy, lift: base, yaw: 0, scale: 1,
    color: '#ffffff', color2: '#ffffff', color3: '#ffffff', params: {}, piece: { name: (name || 'Pieza').slice(0, 40), items },
  }
}

/** Los objetos sueltos de una pieza, con ids nuevos y en coordenadas del escenario. */
export function ungroupPiece(list, piece) {
  const taken = list.filter((o) => o.id !== piece.id)
  return expandObjects([piece]).map((o) => { const c = { ...o, id: nextId(taken) }; taken.push(c); return c })
}

/** Valida una lista de objetos de un archivo: lo desconocido se descarta o se corrige, nunca rompe la escena. */
export function sanitizeObjects(list, max = MAX_OBJECTS, allowPieces = true) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const o of list.slice(0, max)) {
    const piece = allowPieces && o && o.type === PIECE && o.piece && Array.isArray(o.piece.items)
    const actor = allowPieces && o && o.type === STATUE && o.statue ? parseActor(o.statue.actor) : null
    if (!o || typeof o !== 'object' || (!piece && !actor && !(o.type in OBJECT_TYPES))) continue
    if (o.type === STATUE && !actor) continue
    const t = piece || actor ? { colors: { color: ['', '#ffffff'] }, params: {} } : OBJECT_TYPES[o.type], num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
    const id = typeof o.id === 'string' && /^o\d+$/.test(o.id) && !out.some((q) => q.id === o.id) ? o.id : nextId(out)
    const items = piece ? sanitizeObjects(o.piece.items, MAX_PIECE_ITEMS, false) : null
    if (piece && !items.length) continue
    out.push({
      id, type: o.type, visible: o.visible !== false,
      x: clamp(num(o.x, 0), -POS_MAX, POS_MAX), y: clamp(num(o.y, 0), -POS_MAX, POS_MAX),
      lift: clamp(num(o.lift, 0), t.liftMin ?? 0, LIFT_MAX),   // `liftMin` del tipo: la isla puede quedar con la losa hundida a ras del piso
      yaw: ((((num(o.yaw, 0) % 360) + 540) % 360) - 180),
      scale: actor ? 1 : clamp(num(o.scale, 1), SCALE_MIN, SCALE_MAX),
      color: typeof o.color === 'string' && HEX.test(o.color) ? o.color : t.colors.color[1],
      color2: typeof o.color2 === 'string' && HEX.test(o.color2) ? o.color2 : (t.colors.color2?.[1] ?? '#ffffff'),
      color3: typeof o.color3 === 'string' && HEX.test(o.color3) ? o.color3 : (t.colors.color3?.[1] ?? '#ffffff'),
      params: piece || actor ? {} : sanitizeTypeParams(o.type, o.params),
      ...(o.fixed === true && !actor ? { fixed: true } : {}),   // «Fijo»: no cae aunque pierda el apoyo (gravity.js)
      ...(o.type === 'island' && o.ref && typeof o.ref.uid === 'string' && /^[A-Za-z0-9_-]{6,40}$/.test(o.ref.uid) ? { ref: { uid: o.ref.uid, ...(typeof o.ref.creator === 'string' ? { creator: o.ref.creator.slice(0, 32) } : {}), ...(typeof o.ref.owner === 'string' ? { owner: o.ref.owner.slice(0, 32) } : {}) } } : {}),   // identidad de la isla del inventario
      ...(actor ? { statue: { actor: serializeActor({ name: actor.name, a: actor.a, emo: actor.emo }) } } : {}),
      ...(piece ? { piece: { name: typeof o.piece.name === 'string' ? o.piece.name.slice(0, 40) : 'Pieza', items } } : {}),
    })
  }
  return out
}

export { isVisible }
