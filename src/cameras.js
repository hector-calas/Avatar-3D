// ─────────────────────────────────────────────────────────────────────────────
// Cámara de la escena (spec: docs/derecha/mundo/camara.md): encuadres guardados y un recorrido de planos.
// Coordenadas guardadas: las del escenario (X derecha, Y hacia dentro, Z arriba); el código de
// three.js va en Y arriba, y `toWorld` / `toStage` convierten (X → x, Y → −z, Z → y).
// ─────────────────────────────────────────────────────────────────────────────

export const MAX_SHOTS = 24        // encuadres guardados
export const MAX_TRACK = 48        // planos del recorrido
export const FOV_MIN = 10
export const FOV_MAX = 100
export const MOVE_DEFAULT = 1200   // ms de un movimiento de cámara
export const TIME_MAX = 60000

export const toWorld = (p) => [p[0], p[2], -p[1]]
export const toStage = (w) => [w[0], -w[2], w[1]]

/** Cámara vacía: sin encuadres ni recorrido. */
export const emptyCamera = () => ({ shots: [], track: [], loop: false, move: MOVE_DEFAULT })

const COORD = 300
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const vec3 = (v, d) => (Array.isArray(v) && v.length === 3 ? v.map((c, i) => clamp(num(c, d[i]), -COORD, COORD)) : d)

/** Siguiente identificador libre: c1, c2… */
export function nextShotId(shots) {
  let n = 0
  for (const s of shots) { const m = /^c(\d+)$/.exec(s.id); if (m) n = Math.max(n, +m[1]) }
  return 'c' + (n + 1)
}

/** Encuadre nuevo a partir de la cámara actual ({ pos, target } en el escenario, fov). */
export function newShot(shots, view) {
  return { id: nextShotId(shots), name: `Plano ${shots.length + 1}`, pos: view.pos, target: view.target, fov: Math.round(view.fov * 10) / 10 }
}

/** Valida una cámara de un archivo: lo desconocido se descarta o se corrige, nunca rompe la escena. */
export function sanitizeCamera(c) {
  const out = emptyCamera()
  if (!c || typeof c !== 'object') return out
  if (Array.isArray(c.shots)) {
    for (const s of c.shots.slice(0, MAX_SHOTS)) {
      if (!s || typeof s !== 'object') continue
      const id = typeof s.id === 'string' && /^c\d+$/.test(s.id) && !out.shots.some((q) => q.id === s.id) ? s.id : nextShotId(out.shots)
      out.shots.push({
        id, name: typeof s.name === 'string' && s.name.trim() ? s.name.slice(0, 40) : `Plano ${out.shots.length + 1}`,
        pos: vec3(s.pos, [0, -13, 0]), target: vec3(s.target, [0, 0, 0]), fov: clamp(num(s.fov, 44), FOV_MIN, FOV_MAX),
      })
    }
  }
  if (Array.isArray(c.track)) {
    for (const t of c.track.slice(0, MAX_TRACK)) {
      if (!t || !out.shots.some((s) => s.id === t.shot)) continue   // un plano que apunta a un encuadre que no existe se descarta
      out.track.push({ shot: t.shot, move: clamp(Math.round(num(t.move, MOVE_DEFAULT)), 0, TIME_MAX), hold: clamp(Math.round(num(t.hold, 1000)), 0, TIME_MAX) })
    }
  }
  out.loop = c.loop === true
  out.move = clamp(Math.round(num(c.move, MOVE_DEFAULT)), 0, TIME_MAX)
  return out
}
