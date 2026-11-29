import { useState } from 'react'
import { capturePosture, migratePose } from './postureFile.js'
import { FILE_VERSION } from './avatarState.js'

// Una secuencia es una lista de pasos; cada paso es una postura (con posición opcional) y el
// tiempo que dura antes de pasar al siguiente. Como archivo .json:
//   { v: 2, type: 'sequence', name, loop, steps: [ { name, holdMs, pose, pos? } ] }
// `holdMs` son milisegundos (50–60000). Los archivos antiguos con `hold` en segundos se siguen leyendo.
// Las poses se suavizan solas al cambiar de paso, así que `holdMs` incluye el tiempo de la transición.
// Dentro de la aplicación cada paso lleva `hold` en milisegundos.

export const HOLD_MIN = 50       // ms
export const HOLD_MAX = 60000    // ms
export const HOLD_DEFAULT = 1000 // ms
const clampHold = (v) => Math.round(Math.min(HOLD_MAX, Math.max(HOLD_MIN, v)))

export function serializeSequence({ name, loop, steps }) {
  return {
    v: FILE_VERSION, type: 'sequence', name: name || 'secuencia', loop,
    steps: steps.map(({ name: n, hold, pose, pos }) => ({ name: n, holdMs: hold, pose, ...(pos ? { pos } : {}) })),
  }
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
    }))
  return steps.length ? { name: obj.name ?? '', loop: obj.loop !== false, steps } : null
}

/** Estado de la secuencia que se está editando. */
export function useSequence() {
  const [name, setName] = useState('')
  const [loop, setLoop] = useState(true)
  const [steps, setSteps] = useState([])
  const [selected, setSelected] = useState(-1)
  const [defaultHold, setDefaultHold] = useState(HOLD_DEFAULT)   // ms de los pasos nuevos
  const [withPos, setWithPos] = useState(false)   // los pasos nuevos incluyen la posición (persiste al cambiar de pestaña)

  const addStep = (a, withPos) => {
    setSteps((s) => [...s, { name: `Paso ${s.length + 1}`, hold: defaultHold, ...capturePosture(a, withPos) }])
    setSelected(steps.length)
  }
  /** Añade al final una postura ya guardada (de un archivo) por cada elemento { name, pose, pos? }. */
  const addEntries = (entries) => {
    setSteps((s) => [
      ...s,
      ...entries.map((e, i) => ({ name: e.name || `Paso ${s.length + i + 1}`, hold: defaultHold, pose: e.pose, ...(e.pos ? { pos: e.pos } : {}) })),
    ])
  }
  const replaceStep = (i, a, withPos) =>
    setSteps((s) => s.map((st, k) => (k === i ? { name: st.name, hold: st.hold, ...capturePosture(a, withPos) } : st)))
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
  const load = (seq) => { setName(seq.name); setLoop(seq.loop); setSteps(seq.steps); setSelected(-1) }

  return {
    name, setName, loop, setLoop, steps, selected, setSelected, withPos, setWithPos, defaultHold, setDefaultHold,
    addStep, addEntries, replaceStep, removeStep, moveStep, setHold, setAllHold, renameStep, clear, load,
  }
}
