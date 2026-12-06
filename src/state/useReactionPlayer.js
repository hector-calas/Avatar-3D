import { useCallback, useEffect, useRef, useState } from 'react'
import { NEUTRAL, emotionPose } from '../emotions.js'

/**
 * Reacciones (secuencias de emociones con habla, ver reactions.js) para VARIOS avatares a la vez: un
 * conjunto de temporizadores por avatar (spec: docs/izquierda/elenco/avatares.md §6). `applyFace(idAvatar, cambios)`
 * recibe cambios parciales del estado facial ({ pose, emotionId, speaking }).
 *  running      { [idAvatar]: id de la reacción que está sonando }
 *  run(id, reaction, library)  la lanza en ese avatar (sustituye a la que tuviera)
 *  stop(id)     la para (la expresión se queda como esté)      stopAll()  las para todas
 */
export function useReactionPlayer(applyFace) {
  const [running, setRunning] = useState({})
  const timers = useRef({})
  const applyRef = useRef(applyFace)
  applyRef.current = applyFace

  const clear = (id) => { (timers.current[id] ?? []).forEach(clearTimeout); delete timers.current[id] }
  const unmark = (id) => setRunning((r) => { if (!(id in r)) return r; const n = { ...r }; delete n[id]; return n })
  useEffect(() => () => Object.keys(timers.current).forEach(clear), [])

  const stop = useCallback((id) => { clear(id); unmark(id) }, [])
  const stopAll = useCallback(() => { Object.keys(timers.current).forEach(clear); setRunning({}) }, [])

  const run = useCallback((id, reaction, library) => {
    clear(id)
    setRunning((r) => ({ ...r, [id]: reaction.id }))
    const list = []
    let t = 0
    reaction.steps.forEach((step, i) => {
      list.push(setTimeout(() => {
        const e = library[step.emotion]
        if (e) applyRef.current(id, { emotionId: step.emotion, pose: emotionPose(e, step.intensity ?? 1) })
        applyRef.current(id, { speaking: !!step.speak })
      }, t))
      t += step.hold
      if (i === reaction.steps.length - 1) {
        list.push(setTimeout(() => {
          applyRef.current(id, { speaking: false, emotionId: 'neutral', pose: NEUTRAL })
          delete timers.current[id]; unmark(id)
        }, t))
      }
    })
    timers.current[id] = list
  }, [])

  return { running, run, stop, stopAll }
}
