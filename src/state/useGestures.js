import { useCallback, useEffect, useRef } from 'react'
import { GESTURES } from '../gestures.js'
import { patchToPose, poseToPatch } from './avatarState.js'

/**
 * Reproduce los gestos de `gestures.js` sobre un avatar: un temporizador por avatar. `getAvatar(id)` da su estado actual y
 * `patch(id, cambios)` lo modifica. Lanzar otro gesto mientras hay uno en curso restaura antes la postura de partida.
 *  run(id, gestureId)   empieza el gesto        cancel(id)   lo corta y restaura la postura de antes
 */
export function useGestures(getAvatar, patch) {
  const live = useRef({})   // id → { timer, base }
  const api = useRef({ getAvatar, patch })
  api.current = { getAvatar, patch }

  const cancel = useCallback((id) => {
    const g = live.current[id]
    if (!g) return
    clearTimeout(g.timer)
    delete live.current[id]
    api.current.patch(id, poseToPatch(g.base))
  }, [])

  const run = useCallback((id, key) => {
    const def = GESTURES[key], a = api.current.getAvatar(id)
    if (!def || !a) return
    cancel(id)
    const base = patchToPose(a), sp = def.sp ?? 1.5
    const apply = (pose, absolute) => api.current.patch(id, poseToPatch({ ...(absolute ? {} : base), ...pose, sp }))
    const st = (live.current[id] = { timer: 0, base })
    const go = (i) => {
      if (i >= def.steps.length) {
        if (def.stay) { delete live.current[id]; return }
        apply({}, false)
        st.timer = setTimeout(() => { api.current.patch(id, poseToPatch(base)); delete live.current[id] }, def.returnMs ?? 600)
        return
      }
      apply(def.steps[i].pose, !!def.absolute)
      st.timer = setTimeout(() => go(i + 1), def.steps[i].ms)
    }
    go(0)
  }, [cancel])

  useEffect(() => () => Object.values(live.current).forEach((g) => clearTimeout(g.timer)), [])
  return { run, cancel }
}
