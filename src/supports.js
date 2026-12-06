import { OBJECT_TYPES, expandObjects } from './objects.js'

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
  for (const o of expandObjects(objects)) {
    const t = OBJECT_TYPES[o.type]
    if (!o.visible || !t) continue
    const yaw = (o.yaw * Math.PI) / 180, cos = Math.cos(yaw), sin = Math.sin(yaw), s = o.scale
    for (const f of t.support(o.params)) {
      out.push({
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

/**
 * Función `(x, z, ground) → altura del soporte`: la mayor cara superior bajo el punto, o `ground`
 * (el suelo) si no hay ninguna por encima. Se reconstruye solo cuando cambian los objetos.
 */
export function makeSupportFn(objects) {
  const surfaces = worldSurfaces(objects)
  if (!surfaces.length) return null          // sin objetos: el anclaje usa el suelo, como antes
  return (x, z, ground) => {
    let best = ground
    for (const f of surfaces) {
      if (f.top <= best) continue
      const dx = x - f.ox, dz = z - f.oz
      const lx = dx * f.cos - dz * f.sin - f.cx          // al sistema local del objeto (giro inverso)
      const lz = dx * f.sin + dz * f.cos - f.cz
      if (f.round ? (lx * lx) / (f.hx * f.hx) + (lz * lz) / (f.hz * f.hz) <= 1 : Math.abs(lx) <= f.hx && Math.abs(lz) <= f.hz) best = f.top
    }
    return best
  }
}
