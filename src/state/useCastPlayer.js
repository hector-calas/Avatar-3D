import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Reproductor de secuencias de pasos para VARIOS avatares a la vez: un temporizador independiente por
 * avatar (spec: docs/izquierda/elenco/avatares.md §6). `applyStep(avatarId, paso)` se llama al mostrar cada paso.
 * Todas las funciones reciben el `id` del avatar:
 *  get(id)        { activeId, index, ended } de ese avatar. `activeId` es el id de lo que suena
 *                 (null si está parado); `index` es el paso actual (se conserva al parar);
 *                 `ended` es true si terminó sola (sin bucle) y no se ha tocado nada desde entonces.
 *  play(id, { id: etiqueta, steps, intervalMs, from, loop })  empieza o reanuda desde `from`.
 *                 `intervalMs` es un número o una función (paso, índice) → ms que dura ese paso.
 *  stop(id)       para ese avatar sin cambiar su paso.   stopAll()  los para todos.
 *  show(id, steps, i)  muestra un paso a mano y para.
 *  forget(id)     para y olvida a un avatar que se borra.
 */
export function useCastPlayer(applyStep) {
  const [state, setState] = useState({})            // id de avatar → { activeId, index, ended }
  const timers = useRef({})
  const applyRef = useRef(applyStep)
  applyRef.current = applyStep

  const clear = (id) => { clearTimeout(timers.current[id]); delete timers.current[id] }
  useEffect(() => () => Object.keys(timers.current).forEach(clear), [])

  const stop = useCallback((id) => {
    clear(id)
    setState((s) => (!s[id] || (s[id].activeId === null && !s[id].ended) ? s : { ...s, [id]: { ...s[id], activeId: null, ended: false } }))
  }, [])

  const stopAll = useCallback(() => {
    Object.keys(timers.current).forEach(clear)
    setState((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, { ...v, activeId: null, ended: false }])))
  }, [])

  const forget = useCallback((id) => {
    clear(id)
    setState((s) => { if (!(id in s)) return s; const n = { ...s }; delete n[id]; return n })
  }, [])

  const show = useCallback((id, steps, i) => {
    clear(id)
    const step = steps[i]
    if (!step) return
    setState((s) => ({ ...s, [id]: { activeId: null, index: i, ended: false } }))
    applyRef.current(id, step)
  }, [])

  const play = useCallback((id, { id: label, steps, intervalMs, from = 0, loop = true }) => {
    clear(id)
    if (!steps.length) return
    const delayOf = (step, i) => (typeof intervalMs === 'function' ? intervalMs(step, i) : intervalMs)
    const go = (i) => {
      setState((s) => ({ ...s, [id]: { activeId: label, index: i, ended: false } }))
      applyRef.current(id, steps[i])
      timers.current[id] = setTimeout(() => {
        const next = i + 1
        if (next < steps.length) go(next)
        else if (loop) go(0)
        else { delete timers.current[id]; setState((s) => ({ ...s, [id]: { activeId: null, index: i, ended: true } })) }
      }, delayOf(steps[i], i))
    }
    go(Math.min(from, steps.length - 1))
  }, [])

  const get = (id) => state[id] ?? { activeId: null, index: 0, ended: false }

  return { get, play, stop, stopAll, show, forget }
}
