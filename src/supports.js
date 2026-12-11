import { OBJECT_TYPES, expandObjects } from './objects.js'
import { sceneClock } from './sceneClock.js'

// ─────────────────────────────────────────────────────────────────────────────
// Apoyo del avatar en los objetos (spec: docs/derecha/mundo/objetos.md §5, fase E4).
// Cada tipo declara sus superficies de apoyo en coordenadas locales (`support(p)`); aquí se llevan
// al mundo (posición, giro, escala y altura de cada objeto) y se responde a una sola pregunta:
// «¿qué altura tiene el soporte bajo el punto (x, z)?».
// Solo cuenta la cara superior de las superficies: no hay colisión lateral (spec §5).
// Coordenadas: las del mundo de three.js (X derecha, Y arriba, Z hacia el espectador); un objeto
// del escenario en (x, y) está en el mundo en (x, −y).
// ─────────────────────────────────────────────────────────────────────────────

/** Superficies de todos los objetos visibles, ya en coordenadas del mundo. */
export function worldSurfaces(objects) {
  const out = []
  for (const top of objects ?? []) for (const o of expandObjects([top])) {
    const t = OBJECT_TYPES[o.type]
    if (!o.visible || !t) continue
    const yaw = (o.yaw * Math.PI) / 180, cos = Math.cos(yaw), sin = Math.sin(yaw), s = o.scale
    // lo que se mueve solo (isla flotante): desplazamiento [dx, dz, dlift] en el mundo en el instante tt
    const mov = t.motion ? (tt) => { const m = t.motion(o.params, tt); return [m.x, -m.y, m.lift] } : null
    for (const f of t.support(o.params)) {
      out.push({
        mov, oid: top.id,                                    // oid: el objeto de la lista del que sale (una pieza da varias superficies)
        ox: o.x, oz: -o.y, cos, sin,                         // origen y giro del objeto
        cx: f.center[0] * s, cz: f.center[1] * s,            // centro de la superficie, en el sistema local escalado
        hx: (f.size[0] / 2) * s, hz: (f.size[1] / 2) * s,    // semiejes
        round: f.shape === 'cyl',
        top: o.lift + f.top * s,
      })
    }
  }
  return out
}

/** Cuánto por encima de los pies puede estar la cara de una superficie móvil para que recoja al avatar (u). */
export const MOVING_REACH = 2.5

/** ¿Está el punto (x, z del mundo) sobre el piso? `floor` = { size, shape } (disco de radio `size` o cuadrado de lado 2·size). */
export const onFloor = (floor, x, z) => (floor?.shape === 'square' ? Math.max(Math.abs(x), Math.abs(z)) <= floor.size : Math.hypot(x, z) <= floor.size)

/**
 * Función `(x, z, ground, fall) → altura del soporte`: la mayor cara superior bajo el punto, o `ground`
 * (el suelo) si no hay ninguna por encima. Se reconstruye solo cuando cambian los objetos o el piso.
 * Con `fall` verdadero el suelo termina en el borde del piso: fuera de él, y sin objeto debajo, devuelve
 * −Infinity («no hay soporte», el avatar cae). Sin `fall` el suelo sigue siendo infinito, como siempre.
 *
 * Las superficies que se mueven solas (islas) se evalúan en el instante de `sceneClock.t`. Si se pasa `out`, se rellena
 * `out.id` con el índice de la superficie que sostiene el punto (−1 si es el suelo); la función lleva además
 * `shift(id, t0, t1)` → { dx, dz }: cuánto se movió esa superficie entre dos instantes (para llevar encima al avatar).
 */
export function makeSupportFn(objects, floor = null) {
  const surfaces = worldSurfaces(objects)
  if (!surfaces.length && !floor) return null          // sin objetos ni piso: el anclaje usa el suelo, como antes
  const moving = surfaces.some((f) => f.mov)
  let cacheT = NaN, cache = []                         // desplazamiento de cada superficie móvil en el instante cacheT
  const offsets = (t) => {
    if (t !== cacheT) { cacheT = t; cache = surfaces.map((f) => (f.mov ? f.mov(t) : null)) }
    return cache
  }
  // ¿cae el punto (x, z) dentro de la superficie f (desplazada m si se mueve)?
  const inside = (f, m, x, z) => {
    const dx = x - f.ox - (m ? m[0] : 0), dz = z - f.oz - (m ? m[1] : 0)
    const lx = dx * f.cos - dz * f.sin - f.cx          // al sistema local del objeto (giro inverso)
    const lz = dx * f.sin + dz * f.cos - f.cz
    return f.round ? (lx * lx) / (f.hx * f.hx) + (lz * lz) / (f.hz * f.hz) <= 1 : Math.abs(lx) <= f.hx && Math.abs(lz) <= f.hz
  }
  const fn = (x, z, ground, fall = false, out = null, y = NaN) => {
    let best = fall && floor && !onFloor(floor, x, z) ? -Infinity : ground
    let id = -1
    const off = moving ? offsets(sceneClock.t) : null
    for (let i = 0; i < surfaces.length; i++) {
      const f = surfaces[i], m = off && off[i]
      const top = m ? f.top + m[2] : f.top
      if (top <= best) continue
      if (m && top > y + MOVING_REACH) continue          // una isla que pasa por encima de los pies no recoge al avatar (y = altura del punto; NaN = sin límite)
      if (inside(f, m, x, z)) { best = top; id = i }
    }
    if (out) out.id = id
    return best
  }
  /**
   * Gravedad de los objetos (gravity.js): la cara superior más alta que no pasa de `maxTop` bajo el punto, sin contar los objetos de
   * `except` (un Set de ids). El suelo (0) cuenta solo sobre el piso; fuera de él, y sin nada debajo, devuelve −Infinity.
   */
  fn.below = (x, z, maxTop, except = null) => {
    let best = floor ? (onFloor(floor, x, z) ? 0 : -Infinity) : 0
    if (best > maxTop) best = -Infinity
    const off = moving ? offsets(sceneClock.t) : null
    for (let i = 0; i < surfaces.length; i++) {
      const f = surfaces[i]
      if (except && except.has(f.oid)) continue
      const m = off && off[i], top = m ? f.top + m[2] : f.top
      if (top > maxTop || top <= best) continue
      if (inside(f, m, x, z)) best = top
    }
    return best
  }
  fn.shift = (id, t0, t1) => {
    const f = surfaces[id]; if (!f || !f.mov) return null
    const a = f.mov(t0), b = f.mov(t1)
    return { dx: b[0] - a[0], dz: b[1] - a[1] }
  }
  return fn
}
