import { OBJECT_TYPES, isPiece } from './objects.js'
import { worldSurfaces } from './supports.js'

// ─────────────────────────────────────────────────────────────────────────────
// Gravedad de los objetos (spec: docs/derecha/mundo/objetos.md «Gravedad de los objetos»). Todo objeto se apoya en el piso, en una
// isla o en otro objeto; si lo que tiene debajo desaparece (se va o se captura una isla, se borra o se mueve el objeto de debajo)
// cae: al siguiente apoyo si lo hay (su `lift` baja hasta él) o al vacío, donde se pierde.
//
// Lo que hay a la vista y sin apoyo a propósito se respeta: un objeto que el usuario suspendió en el aire (altura a mano), o que ya
// estaba así al cargar la escena (lámparas colgadas, cuadros, ventanas), solo cae si antes estaba apoyado y pierde ese apoyo.
// Excepción: lo que se coloca o se mueve a ras del suelo (lift ≤ TOL) sobre el vacío cae siempre (nada nuevo puede quedarse en el vacío).
// No caen: las estatuas, lo que se mueve solo (islas) ni los tipos con `noGravity`.
// ─────────────────────────────────────────────────────────────────────────────

export const TOL = 0.06          // u de holgura para dar un objeto por apoyado
const MAX_SAMPLES = 9

/** ¿Está sometido a la gravedad? (las estatuas, las islas y lo marcado `noGravity` no). */
export const hasGravity = (o) => {
  if (o.fixed) return false                       // la marca «Fijo»: se queda donde está
  if (isPiece(o)) return true
  const t = OBJECT_TYPES[o.type]
  return !!t && !t.motion && !t.noGravity
}

/** Puntos (x, z del mundo) con los que un objeto se apoya: su centro y las esquinas, algo hacia dentro, de cada superficie suya. */
export function footprint(o) {
  const pts = [[o.x, -o.y]]
  for (const f of worldSurfaces([o])) {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const k = f.round ? 0.62 : 0.8, lx = a * f.hx * k + f.cx, lz = b * f.hz * k + f.cz
      pts.push([f.ox + lx * f.cos + lz * f.sin, f.oz - lx * f.sin + lz * f.cos])
    }
  }
  return pts.length > MAX_SAMPLES ? pts.filter((_, i) => i === 0 || i % Math.ceil(pts.length / MAX_SAMPLES) === 0) : pts
}

/**
 * Un paso de gravedad. `fn` = makeSupportFn de la escena, `memo` = Map id → { x, y, lift, rest } (lo que se vio en el paso anterior;
 * se actualiza aquí) y `fps` = caché de huellas. `initial`: primer paso tras cargar una escena: lo que ya está en el vacío se deja (los fondos
 * de las escenas hechas tienen árboles y edificios más allá del piso); cae solo lo que se toque o pierda su apoyo después. `release`: Set de ids que se tratan como si estuvieran apoyados (lo que se montó con la gravedad apagada: al encenderla cae si no tiene apoyo). Devuelve { lands: Map id → nuevo lift, lost: Set de ids que caen al vacío }.
 */
export function stepGravity(objects, fn, memo, fps, initial = false, release = null) {
  const lands = new Map(), lost = new Set()
  if (!fn?.below) return { lands, lost }
  const live = new Set()
  let again = true, guard = 0
  while (again && guard++ < 8) {
    again = false
    for (const o of objects) {
      if (!o.visible || !hasGravity(o) || lost.has(o.id) || lands.has(o.id)) continue
      live.add(o.id)
      let fp = fps.get(o.id)
      if (!fp || fp.x !== o.x || fp.y !== o.y || fp.yaw !== o.yaw || fp.scale !== o.scale || fp.piece !== o.piece || fp.params !== o.params) {
        fp = { x: o.x, y: o.y, yaw: o.yaw, scale: o.scale, piece: o.piece, params: o.params, pts: footprint(o) }; fps.set(o.id, fp)
      }
      let base = -Infinity
      for (const p of fp.pts) base = Math.max(base, fn.below(p[0], p[1], o.lift + TOL, lost))
      const rest = base > -Infinity && Math.abs(o.lift - base) <= TOL
      const m = memo.get(o.id)
      const was = (!!m && m.x === o.x && m.y === o.y && m.lift === o.lift && m.rest) || (!!release && release.has(o.id))   // sin tocar desde que estaba apoyado; o soltado al volver a encender la gravedad
      if (rest) { memo.set(o.id, { x: o.x, y: o.y, lift: o.lift, rest: true }); continue }
      if (base === -Infinity) {
        if (was || (o.lift <= TOL && !initial)) { lost.add(o.id); again = true; continue }
      } else if (was) { lands.set(o.id, base); memo.set(o.id, { x: o.x, y: o.y, lift: base, rest: true }); continue }
      memo.set(o.id, { x: o.x, y: o.y, lift: o.lift, rest: false })
    }
  }
  for (const id of [...memo.keys()]) if (!live.has(id)) memo.delete(id)
  for (const id of [...fps.keys()]) if (!live.has(id)) fps.delete(id)
  return { lands, lost }
}

/**
 * Qué se soltaría al volver a encender la gravedad de los objetos (spec: docs/derecha/mundo/formas_curvas_y_montaje.md §1.2): lo que es
 * nuevo o cambió de sitio (x, y, altura) desde que se apagó, comparado con la foto `snap` (Map id → { x, y, lift }) tomada al apagarla.
 * Lo que no se tocó conserva su comportamiento de siempre (una lámpara colgada de una escena hecha sigue colgada).
 */
export function releaseSet(objects, snap) {
  const out = new Set()
  for (const o of objects) {
    const s = snap?.get(o.id)
    if (!s || s.x !== o.x || s.y !== o.y || s.lift !== o.lift) out.add(o.id)
  }
  return out
}

/** La foto de los objetos para `releaseSet`. */
export const snapshotObjects = (objects) => new Map(objects.map((o) => [o.id, { x: o.x, y: o.y, lift: o.lift }]))

/** Cuántos objetos caerían (y cuántos se perderían en el vacío) si se soltaran los de `release` ahora: sin aplicar nada. */
export function countFalls(objects, fn, release) {
  const { lands, lost } = stepGravity(objects, fn, new Map(), new Map(), false, release)
  return { lands: lands.size, lost: lost.size }
}
