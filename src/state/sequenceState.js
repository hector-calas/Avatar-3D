import { useState } from 'react'
import { capturePosture, migratePose } from './postureFile.js'
import { FILE_VERSION } from './avatarState.js'
import { sanitizePose } from './useEmotions.js'

// Una secuencia es una lista de pasos; cada paso es una postura (con posición opcional) y el
// tiempo que dura antes de pasar al siguiente. Como archivo .json:
//   { v: 2, type: 'sequence', name, loop, relative?, steps: [ { name, holdMs, pose, pos?, emotion? } ] }
// `emotion` ({ id, intensity, pose }) es la expresión facial del paso (opcional: sin ella la cara no cambia).
// `holdMs` son milisegundos (50–60000). Los archivos antiguos con `hold` en segundos se siguen leyendo.
// `relative` (opcional, por defecto false): las posiciones de los pasos se leen como un desplazamiento
// respecto al sitio donde esté el avatar al empezar (ver `placeSteps`), para que varios avatares
// ejecuten la misma secuencia sin superponerse.
// Las poses se suavizan solas al cambiar de paso, así que `holdMs` incluye el tiempo de la transición.
// Dentro de la aplicación cada paso lleva `hold` en milisegundos.

export const HOLD_MIN = 50       // ms
export const HOLD_MAX = 60000    // ms
export const HOLD_DEFAULT = 1000 // ms
const clampHold = (v) => Math.round(Math.min(HOLD_MAX, Math.max(HOLD_MIN, v)))

export function serializeSequence({ name, loop, steps, relative }) {
  return {
    v: FILE_VERSION, type: 'sequence', name: name || 'secuencia', loop, ...(relative ? { relative: true } : {}),
    steps: steps.map(({ name: n, hold, pose, pos, emotion }) => ({ name: n, holdMs: hold, pose, ...(pos ? { pos } : {}), ...(emotion ? { emotion } : {}) })),
  }
}

/** Expresión de un paso de un archivo → { emotion: { id, intensity, pose } } validada, o {} si no es válida. */
function parseFace(e) {
  if (!e || typeof e !== 'object' || !e.pose || typeof e.pose !== 'object') return {}
  const k = typeof e.intensity === 'number' && Number.isFinite(e.intensity) ? Math.min(1.4, Math.max(0, e.intensity)) : 1
  return { emotion: { id: typeof e.id === 'string' ? e.id : null, intensity: k, pose: sanitizePose(e.pose) } }
}

/** Archivo cargado → { name, loop, steps } (o null si no es una secuencia válida). */
export function parseSequence(obj) {
  if (!obj || ![1, 2].includes(obj.v) || obj.type !== 'sequence' || !Array.isArray(obj.steps)) return null
  const steps = obj.steps
    .filter((s) => s && s.pose && typeof s.pose === 'object')
    .map((s, i) => ({
      name: typeof s.name === 'string' && s.name ? s.name : `Paso ${i + 1}`,
      hold: typeof s.holdMs === 'number' ? clampHold(s.holdMs)
        : typeof s.hold === 'number' ? clampHold(s.hold * 1000)   // archivo antiguo: segundos
          : HOLD_DEFAULT,
      pose: migratePose(s.pose, obj.v),
      ...(s.pos ? { pos: s.pos } : {}),
      ...parseFace(s.emotion),
    }))
  return steps.length ? { name: obj.name ?? '', loop: obj.loop !== false, relative: obj.relative === true, steps } : null
}

/**
 * Pasos con las posiciones llevadas al sitio de un avatar: el paso `from` ocurre donde está el avatar
 * (`cur` = { x, y, yaw }) y el resto conserva su desplazamiento y su giro respecto a ese (una
 * transformación rígida: si el avatar mira hacia otro lado, toda la coreografía gira con él).
 * La referencia es la última posición guardada en `from` o antes; si no hay ninguna, la primera de la
 * secuencia. Los pasos sin posición no cambian, y sin ninguna posición se devuelven los mismos pasos.
 * El giro `yaw` va en grados y crece en sentido antihorario visto desde arriba, igual que `avatarYaw`.
 */
export function placeSteps(steps, from, cur) {
  let ref = null
  for (let i = Math.min(from, steps.length - 1); i >= 0 && !ref; i--) ref = steps[i].pos ?? null
  if (!ref) ref = steps.find((s) => s.pos)?.pos ?? null
  if (!ref) return steps
  const dyaw = cur.yaw - (ref.yaw ?? 0), r = (dyaw * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r)
  return steps.map((st) => {
    if (!st.pos) return st
    const dx = st.pos.x - ref.x, dy = st.pos.y - ref.y
    return { ...st, pos: { x: cur.x + dx * c - dy * s, y: cur.y + dx * s + dy * c, yaw: (st.pos.yaw ?? 0) + dyaw } }
  })
}

/** Estado de la secuencia que se está editando. */
export function useSequence() {
  const [name, setName] = useState('')
  const [loop, setLoop] = useState(true)
  const [relative, setRelative] = useState(false)   // posiciones relativas al avatar (ver placeSteps)
  const [steps, setSteps] = useState([])
  const [selected, setSelected] = useState(-1)
  const [defaultHold, setDefaultHold] = useState(HOLD_DEFAULT)   // ms de los pasos nuevos
  const [withPos, setWithPos] = useState(false)   // los pasos nuevos incluyen la posición (persiste al cambiar de pestaña)
  const [withEmo, setWithEmo] = useState(false)   // los pasos nuevos incluyen la expresión facial

  const addStep = (a, withPos, face) => {
    setSteps((s) => [...s, { name: `Paso ${s.length + 1}`, hold: defaultHold, ...capturePosture(a, withPos, face) }])
    setSelected(steps.length)
  }
  /** Añade al final una postura ya guardada (de un archivo) por cada elemento { name, pose, pos? }. */
  const addEntries = (entries) => {
    setSteps((s) => [
      ...s,
      ...entries.map((e, i) => ({ name: e.name || `Paso ${s.length + i + 1}`, hold: defaultHold, pose: e.pose, ...(e.pos ? { pos: e.pos } : {}) })),
    ])
  }
  const replaceStep = (i, a, withPos, face) =>
    setSteps((s) => s.map((st, k) => (k === i ? { name: st.name, hold: st.hold, ...capturePosture(a, withPos, face) } : st)))
  const removeStep = (i) => {
    setSteps((s) => s.filter((_, k) => k !== i))
    setSelected((sel) => (sel === i ? -1 : sel > i ? sel - 1 : sel))
  }
  const moveStep = (i, d) => {
    const j = i + d
    if (j < 0 || j >= steps.length) return
    setSteps((s) => { const n = [...s]; [n[i], n[j]] = [n[j], n[i]]; return n })
    setSelected((sel) => (sel === i ? j : sel === j ? i : sel))
  }
  const setHold = (i, v) =>
    setSteps((s) => s.map((st, k) => (k === i ? { ...st, hold: clampHold(v) } : st)))
  /** Pone el mismo tiempo (ms) en todos los pasos. */
  const setAllHold = (v) => setSteps((s) => s.map((st) => ({ ...st, hold: clampHold(v) })))
  const renameStep = (i, v) => setSteps((s) => s.map((st, k) => (k === i ? { ...st, name: v } : st)))
  const clear = () => { setSteps([]); setSelected(-1) }
  const load = (seq) => { setName(seq.name); setLoop(seq.loop); setRelative(!!seq.relative); setSteps(seq.steps); setSelected(-1) }

  return {
    name, setName, loop, setLoop, relative, setRelative, steps, selected, setSelected, withPos, setWithPos, withEmo, setWithEmo, defaultHold, setDefaultHold,
    addStep, addEntries, replaceStep, removeStep, moveStep, setHold, setAllHold, renameStep, clear, load,
  }
}
