import { useCallback, useEffect, useRef, useState } from 'react'
import { toWorld } from '../cameras.js'

/**
 * Reproduce el recorrido de la cámara: una lista de planos { shot, move, hold } que se recorren uno tras
 * otro. En cada plano la cámara vuela al encuadre en `move` ms y se queda `hold` ms. `rigRef` es la
 * cámara del lienzo (Stage.jsx: get, set, flyTo, stop).
 *  playing / index  si suena y en qué plano va
 *  play(shots, track, loop)  empieza por el primer plano      stop()  para donde esté la cámara
 */
export function useCameraTrack(rigRef) {
  const [state, setState] = useState({ playing: false, index: 0 })
  const timer = useRef(null)
  const clear = () => { clearTimeout(timer.current); timer.current = null }
  useEffect(() => clear, [])

  const stop = useCallback(() => {
    clear()
    rigRef.current?.stop()
    setState((s) => (s.playing ? { ...s, playing: false } : s))
  }, [rigRef])

  const play = useCallback((shots, track, loop) => {
    clear()
    const list = track.map((t) => ({ ...t, shot: shots.find((s) => s.id === t.shot) })).filter((t) => t.shot)
    if (!list.length || !rigRef.current) return
    const go = (i) => {
      const t = list[i]
      setState({ playing: true, index: i })
      rigRef.current?.flyTo({ pos: toWorld(t.shot.pos), target: toWorld(t.shot.target), fov: t.shot.fov }, t.move)
      timer.current = setTimeout(() => {
        const next = i + 1
        if (next < list.length) go(next)
        else if (loop) go(0)
        else { timer.current = null; setState({ playing: false, index: i }) }
      }, t.move + t.hold)
    }
    go(0)
  }, [rigRef])

  return { ...state, play, stop }
}
