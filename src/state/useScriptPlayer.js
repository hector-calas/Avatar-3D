import { useCallback, useEffect, useRef, useState } from 'react'
import { scriptDuration } from '../script.js'

/**
 * Reproductor del guion (src/script.js): programa un temporizador por evento y llama a `run(evento)`
 * cuando le toca. Con `loop` vuelve a empezar al terminar.
 *  playing  si está en marcha        play(script, desdeMs = 0)  empieza desde ese instante        stop()  lo para
 */
export function useScriptPlayer(run) {
  const [playing, setPlaying] = useState(false)
  const timers = useRef([])
  const runRef = useRef(run)
  runRef.current = run

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  const stop = useCallback(() => { clear(); setPlaying(false) }, [])

  const play = useCallback((script, from = 0) => {
    clear()
    if (!script.cues.length) return
    const dur = scriptDuration(script)
    const pass = (desde) => {
      script.cues.filter((c) => c.ms >= desde).forEach((c) => timers.current.push(setTimeout(() => runRef.current(c), c.ms - desde)))
      timers.current.push(setTimeout(() => {
        if (script.loop) { timers.current = []; pass(0) } else { timers.current = []; setPlaying(false) }
      }, Math.max(0, dur - desde)))
    }
    setPlaying(true)
    pass(from)
  }, [])

  return { playing, play, stop }
}
