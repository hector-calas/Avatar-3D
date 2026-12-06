import { useEffect, useRef } from 'react'

// Control por teclado del avatar seleccionado, tipo «tanque» (relativo al propio avatar):
//   Espacio salta
//   W / ↑   camina mientras se mantenga pulsada (con Mayús, corre)      A / ←   gira a su izquierda      D / →   gira a su derecha
// Camina = pone `walking` (y `gait`: 'walk' o 'run') del avatar; girar = `control.current.turn` (−1, 0, 1), que lee Face.jsx y convierte en giro
// continuo (ver TURN_DEG_S). Se ignora al escribir en un campo y con Ctrl, Alt o Meta (para no pisar Ctrl+Z, etc.).
// Al soltar todo, o al cambiar de avatar o perder el foco, se para.
const FWD = ['KeyW', 'ArrowUp'], LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight']
const ALL = new Set([...FWD, ...LEFT, ...RIGHT])

export function useWalkKeys({ enabled, avatarId, setWalking, control, onJump }) {
  const down = useRef(new Set())
  const walkingRef = useRef(false)
  const runRef = useRef(false)
  useEffect(() => {
    if (!enabled || !avatarId) return undefined
    const keys = down.current
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && !/^(range|checkbox|radio|button)$/.test(e.target.type ?? '') || e.target?.isContentEditable
    const any = (list) => list.some((c) => keys.has(c))
    let run = false   // Mayús pulsada
    const refresh = () => {
      control.current.turn = (any(LEFT) ? 1 : 0) - (any(RIGHT) ? 1 : 0)   // yaw crece en sentido antihorario visto desde arriba: izquierda = +
      const fwd = any(FWD)
      if (fwd !== walkingRef.current || (fwd && run !== runRef.current)) { walkingRef.current = fwd; runRef.current = run; setWalking(fwd, run) }
    }
    const onDown = (e) => {
      if (e.key === 'Shift') { if (!run) { run = true; refresh() } return }
      if (e.code === 'Space' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !typing(e)) { e.preventDefault(); onJump?.(); return }
      if (!ALL.has(e.code) || e.ctrlKey || e.altKey || e.metaKey || typing(e)) return
      e.preventDefault()
      if (!keys.has(e.code)) { keys.add(e.code); refresh() }
    }
    const onUp = (e) => { if (e.key === 'Shift') { if (run) { run = false; refresh() } return } if (keys.delete(e.code)) refresh() }
    const release = () => { keys.clear(); run = false; refresh() }
    window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp); window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', release)
      keys.clear(); control.current.turn = 0
      if (walkingRef.current) { walkingRef.current = false; runRef.current = false; setWalking(false) }
    }
  }, [enabled, avatarId, setWalking, control, onJump])
}
