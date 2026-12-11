import { OBJECT_TYPES, MAX_OBJECTS, isPiece, isStatue, sanitizeObjects } from './objects.js'

// ─────────────────────────────────────────────────────────────────────────────
// Registro de construcción (spec: docs/derecha/mundo/objetos.md, «Registro de construcción»).
// Cada cambio de la lista de objetos se reduce a operaciones pequeñas y serializables, calculadas por
// diferencia entre la lista de antes y la de después (así sirve para cualquier botón, deslizador o arrastre):
//   { op: 'add', obj }                    objeto nuevo
//   { op: 'del', id }                     objeto quitado
//   { op: 'set', id, patch }              campos cambiados de un objeto (x, y, lift, yaw, scale, visible, fixed,
//                                         color, color2, color3, params, piece, statue)
// Este módulo es puro (sin React): lo usa state/useBuildLog.js y se puede probar con node.
// ─────────────────────────────────────────────────────────────────────────────

export const LOG_VERSION = 1
export const MAX_LOG_ENTRIES = 20000   // pasos de un registro (un arrastre largo son muchos)
export const MAX_OPS_PER_ENTRY = 400

const SIMPLE = ['x', 'y', 'lift', 'yaw', 'scale', 'visible', 'color', 'color2', 'color3', 'fixed']
const PATCH_KEYS = [...SIMPLE, 'params', 'piece', 'statue']

/** Operaciones que llevan la lista `prev` a la lista `next` (vacío si no hay diferencia). */
export function diffOps(prev, next) {
  const ops = []
  const inNext = new Set(next.map((o) => o.id))
  const before = new Map(prev.map((o) => [o.id, o]))
  for (const o of prev) if (!inNext.has(o.id)) ops.push({ op: 'del', id: o.id })
  for (const o of next) {
    const p = before.get(o.id)
    if (!p) { ops.push({ op: 'add', obj: o }); continue }
    if (p === o) continue
    if (p.type !== o.type) { ops.push({ op: 'del', id: o.id }, { op: 'add', obj: o }); continue }
    const patch = {}
    for (const k of SIMPLE) if (p[k] !== o[k]) patch[k] = o[k]
    if (p.params !== o.params && JSON.stringify(p.params) !== JSON.stringify(o.params)) patch.params = o.params
    if (p.piece !== o.piece && JSON.stringify(p.piece) !== JSON.stringify(o.piece)) patch.piece = o.piece
    if (p.statue !== o.statue && JSON.stringify(p.statue) !== JSON.stringify(o.statue)) patch.statue = o.statue
    if (Object.keys(patch).length) ops.push({ op: 'set', id: o.id, patch })
  }
  return ops
}

/**
 * Aplica operaciones a una lista (devuelve una lista nueva). Todo lo que entra pasa por `sanitizeObjects`,
 * así que un registro de un archivo no puede romper la escena: lo no válido se corrige o se descarta.
 */
export function applyOps(list, ops) {
  let out = list
  for (const op of (Array.isArray(ops) ? ops : []).slice(0, MAX_OPS_PER_ENTRY)) {
    if (!op || typeof op !== 'object') continue
    if (op.op === 'del') out = out.filter((o) => o.id !== op.id)
    else if (op.op === 'add') {
      const [o] = sanitizeObjects([op.obj])
      if (o && !out.some((q) => q.id === o.id) && out.length < MAX_OBJECTS) out = [...out, o]
    } else if (op.op === 'set') {
      const cur = out.find((o) => o.id === op.id)
      if (!cur || !op.patch || typeof op.patch !== 'object') continue
      const patch = {}
      for (const k of PATCH_KEYS) if (k in op.patch) patch[k] = op.patch[k]
      const [o] = sanitizeObjects([{ ...cur, ...patch }])
      if (o) out = out.map((q) => (q.id === op.id ? { ...o, id: op.id } : q))
    }
  }
  return out
}

const typeName = (o) => (isPiece(o) ? 'pieza' : isStatue(o) ? 'estatua' : (OBJECT_TYPES[o.type]?.label ?? o.type).toLowerCase())

/** Nombre corto de lo que hizo una operación o un grupo de ellas («Mover», «Añadir bloque»…). */
export function labelOf(ops) {
  const adds = ops.filter((o) => o.op === 'add'), dels = ops.filter((o) => o.op === 'del'), sets = ops.filter((o) => o.op === 'set')
  if (adds.length && !dels.length && !sets.length) return adds.length === 1 ? `Añadir ${typeName(adds[0].obj)}` : `Añadir ${adds.length} objetos`
  if (dels.length && !adds.length && !sets.length) return dels.length === 1 ? 'Borrar objeto' : `Borrar ${dels.length} objetos`
  if (sets.length && !adds.length && !dels.length) {
    if (sets.length > 1) return `Editar ${sets.length} objetos`
    const ks = Object.keys(sets[0].patch)
    const only = (names) => ks.every((k) => names.includes(k))
    if (only(['x', 'y'])) return 'Mover'
    if (only(['lift'])) return 'Subir o bajar'
    if (only(['yaw'])) return 'Girar'
    if (only(['scale'])) return 'Cambiar tamaño'
    if (only(['visible'])) return sets[0].patch.visible ? 'Mostrar' : 'Ocultar'
    if (only(['color', 'color2', 'color3'])) return 'Cambiar color'
    if (only(['params'])) return 'Cambiar forma'
    return 'Editar'
  }
  return `Cambiar ${ops.length} cosas`
}

/** Clave para fundir cambios seguidos del mismo tipo sobre el mismo objeto (un arrastre = un paso de deshacer). */
export function coalesceKey(ops) {
  if (ops.length !== 1 || ops[0].op !== 'set') return null
  return ops[0].id + ':' + Object.keys(ops[0].patch).sort().join(',')
}

// ── Archivo del registro ─────────────────────────────────────────────────────

/** { v, type: 'build-log', name, start, entries: [{ ms, label, ops }], durationMs } */
export function makeLog(name, start, entries, extra = {}) {
  return {
    v: LOG_VERSION, type: 'build-log', name: (name || 'construccion').slice(0, 60), start, entries,
    ...(extra.objGravity === false ? { objGravity: false } : {}),   // grabado con la gravedad de los objetos apagada
    durationMs: entries.length ? entries[entries.length - 1].ms : 0,
  }
}

/** Valida un registro cargado de un archivo; devuelve null si no lo es. La lista inicial se sanea aquí y las operaciones al aplicarlas. */
export function parseLog(obj) {
  if (!obj || obj.type !== 'build-log' || obj.v !== LOG_VERSION || !Array.isArray(obj.start) || !Array.isArray(obj.entries)) return null
  const entries = []
  for (const e of obj.entries.slice(0, MAX_LOG_ENTRIES)) {
    if (!e || !Array.isArray(e.ops) || typeof e.ms !== 'number' || !Number.isFinite(e.ms)) continue
    entries.push({ ms: Math.max(0, Math.round(e.ms)), label: typeof e.label === 'string' ? e.label.slice(0, 60) : '', ops: e.ops.slice(0, MAX_OPS_PER_ENTRY) })
  }
  entries.sort((a, b) => a.ms - b.ms)
  return makeLog(typeof obj.name === 'string' ? obj.name : '', sanitizeObjects(obj.start), entries, { objGravity: obj.objGravity })
}
