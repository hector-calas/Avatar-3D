import { useCallback, useEffect, useRef, useState } from 'react'
import { scriptDuration } from '../script.js'

/**
 * Reproductor del guion (src/script.js): programa un temporizador por evento y llama a `run(evento)`
 * cuando le toca. Con `loop` vuelve a empezar al terminar.
 *  playing  si está en marcha        play(script)  empieza desde el principio        stop()  lo para
 */
export function useScriptPlayer(run) {
  const [playing, setPlaying] = useState(false)
  const timers = useRef([])
  const runRef = useRef(run)
  runRef.current = run

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  const stop = useCallback(() => { clear(); setPlaying(false) }, [])

  const play = useCallback((script) => {
    clear()
    if (!script.cues.length) return
    const dur = scriptDuration(script)
    const pass = () => {
      script.cues.forEach((c) => timers.current.push(setTimeout(() => runRef.current(c), c.ms)))
      timers.current.push(setTimeout(() => {
        if (script.loop) { timers.current = []; pass() } else { timers.current = []; setPlaying(false) }
      }, dur))
    }
    setPlaying(true)
    pass()
  }, [])

  return { playing, play, stop }
}
