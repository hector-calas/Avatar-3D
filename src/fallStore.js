import { GRAVITY } from './ground.js'

// Caída de los objetos (solo el dibujo; el cambio de verdad lo hace gravity.js en la lista de objetos). Cuando un objeto cae se
// apunta aquí: `dy0` = cuánto más alto estaba de donde queda (aterriza) o `ghost` (cae al vacío, ya fuera de la lista). El tiempo
// es el del reloj de la escena, así que la caída es la misma al grabar un vídeo.
export const fallStore = new Map()   // id → { t0, dy0, ghost }

/** Desplazamiento vertical que hay que sumar al dibujo del objeto `id` en el instante `t` (≤ 0 al caer al vacío; ≥ 0 al aterrizar). */
export function fallOffset(id, t) {
  const f = fallStore.get(id)
  if (!f) return 0
  const tau = Math.max(0, t - f.t0), d = 0.5 * GRAVITY * tau * tau
  if (f.ghost) return -d
  const y = f.dy0 - d
  if (y <= 0) { fallStore.delete(id); return 0 }
  return y
}

/** Segundos que tarda en caer una altura `h` (u). */
export const fallTime = (h) => Math.sqrt((2 * Math.max(0, h)) / GRAVITY)
