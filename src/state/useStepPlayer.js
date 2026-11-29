import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Reproductor de secuencias de pasos (kata, salsa y secuencias de posturas).
 * `applyStep(paso)` se llama al mostrar cada paso. Devuelve:
 *  activeId  id de lo que suena ahora (null si está parado)
 *  index     paso actual (se conserva al parar)
 *  play({ id, steps, intervalMs, from, loop })  empieza (o reanuda desde `from`).
 *            `intervalMs` es un número o una función (paso, índice) → ms que dura ese paso.
 *            Con loop (por defecto) vuelve al principio; sin loop se para tras el último paso.
 *  stop()    para sin cambiar el paso
 *  show(steps, i)  muestra un paso a mano y para
 */
export function useStepPlayer(applyStep) {
  const [state, setState] = useState({ activeId: null, index: 0 })
  const timer = useRef(null)
  const applyRef = useRef(applyStep)
  applyRef.current = applyStep

  const clear = () => { clearTimeout(timer.current); timer.current = null }
  useEffect(() => clear, [])

  const stop = useCallback(() => {
    clear()
    setState((s) => (s.activeId === null ? s : { ...s, activeId: null }))
  }, [])

  const show = useCallback((steps, i) => {
    clear()
    const step = steps[i]
    if (!step) return
    setState({ activeId: null, index: i })
    applyRef.current(step)
  }, [])

  const play = useCallback(({ id, steps, intervalMs, from = 0, loop = true }) => {
    clear()
    if (!steps.length) return
    const delayOf = (step, i) => (typeof intervalMs === 'function' ? intervalMs(step, i) : intervalMs)
    const go = (i) => {
      setState({ activeId: id, index: i })
      applyRef.current(steps[i])
      timer.current = setTimeout(() => {
        const next = i + 1
        if (next < steps.length) go(next)
        else if (loop) go(0)
        else { timer.current = null; setState({ activeId: null, index: i }) }
      }, delayOf(steps[i], i))
    }
    go(Math.min(from, steps.length - 1))
  }, [])

  return { activeId: state.activeId, index: state.index, play, stop, show }
}
