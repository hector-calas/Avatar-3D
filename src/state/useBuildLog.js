import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { diffOps, applyOps, labelOf, coalesceKey, makeLog, MAX_LOG_ENTRIES } from '../buildLog.js'
import { sanitizeObjects } from '../objects.js'

const MAX_UNDO = 200        // pasos que se pueden deshacer
const COALESCE_MS = 800     // cambios seguidos del mismo tipo sobre el mismo objeto cuentan como un paso (un arrastre)
const MAX_GAP = 1500        // al reproducir, las pausas largas se acortan a esto (ms, antes de dividir por la velocidad)
const now = () => performance.now()

/**
 * Lista de objetos del escenario con **deshacer/rehacer** y **registro de construcción** (src/buildLog.js).
 * Todo cambio pasa por `setObjects` (misma firma que el de useState: valor o función); de cada cambio se
 * calculan las operaciones por diferencia, así que no importa qué botón, deslizador o arrastre lo hizo.
 *
 *  objects, setObjects      la lista y su cambio (con historia). Mientras se reproduce un registro se ignora.
 *  settleObjects(u)         cambio SIN historia ni registro (lo que cae por gravedad: gravity.js)
 *  loadObjects(list)        sustituye la lista SIN historia y la vacía (cargar escena, empezar de nuevo)
 *  undo(), redo()           y `canUndo`, `canRedo`, `undoLabel`, `redoLabel`, `recent` (últimos pasos, el más nuevo primero)
 *  startRec(), stopRec()    grabar (parte de la lista de ese momento); `recording`, `recCount`, `log` (el último, listo para guardar)
 *  setLog(log)              pone un registro cargado de un archivo; `log` es null si no hay
 *  play(log, speed), stopPlay()  reproduce un registro desde su lista inicial; `replaying`, `progress` {index, total}
 *  El final de una reproducción queda como un paso de deshacer: Ctrl+Z devuelve la escena de antes.
 */
export function useBuildLog(meta = {}) {   // `meta`: { objGravity } se anota en la cabecera de lo que se graba (buildLog.makeLog)
  const metaRef = useRef(meta); metaRef.current = meta
  const objRef = useRef([]), loadRev = useRef(0)
  const [objects, setObj] = useState([])
  const past = useRef([]), future = useRef([])
  const rec = useRef(null)      // { start, t0, entries } mientras se graba
  const playing = useRef(null)  // { snapshot, index, total, timer } mientras se reproduce
  const [log, setLogState] = useState(null)
  const [, bump] = useReducer((n) => n + 1, 0)

  const show = (list) => { objRef.current = list; setObj(list) }
  const note = (label, ops) => {
    const r = rec.current
    if (r && r.entries.length < MAX_LOG_ENTRIES) r.entries.push({ ms: Math.round(now() - r.t0), label, ops })
  }

  const setObjects = useCallback((u) => {
    if (playing.current) return
    const prev = objRef.current, next = typeof u === 'function' ? u(prev) : u
    if (next === prev) return
    const ops = diffOps(prev, next)
    if (!ops.length) return
    const label = labelOf(ops), key = coalesceKey(ops), t = now(), top = past.current[past.current.length - 1]
    if (key && top && top.key === key && t - top.t < COALESCE_MS) { top.after = next; top.t = t }
    else { past.current.push({ before: prev, after: next, label, key, t }); if (past.current.length > MAX_UNDO) past.current.shift() }
    future.current = []
    note(label, ops)
    show(next); bump()
  }, [])

  // cambio que no es de quien construye (la gravedad de gravity.js): ni deshacer, ni registro; se vuelve a derivar solo
  const settleObjects = useCallback((u) => {
    const prev = objRef.current, next = typeof u === 'function' ? u(prev) : u
    if (next !== prev) show(next)
  }, [])

  const loadObjects = useCallback((list) => {
    if (playing.current) { clearTimeout(playing.current.timer); playing.current = null }
    rec.current = null; loadRev.current++
    past.current = []; future.current = []
    show(list); bump()
  }, [])

  const undo = useCallback(() => {
    if (playing.current) return
    const e = past.current.pop()
    if (!e) return
    future.current.push(e)
    note('Deshacer: ' + e.label, diffOps(objRef.current, e.before))
    show(e.before); bump()
  }, [])

  const redo = useCallback(() => {
    if (playing.current) return
    const e = future.current.pop()
    if (!e) return
    past.current.push(e)
    note('Rehacer: ' + e.label, diffOps(objRef.current, e.after))
    show(e.after); bump()
  }, [])

  // ── grabar ──
  const startRec = useCallback(() => {
    if (playing.current) return
    rec.current = { start: objRef.current, t0: now(), entries: [] }
    bump()
  }, [])
  const stopRec = useCallback((name) => {
    const r = rec.current
    if (!r) return null
    rec.current = null
    const lg = makeLog(name, r.start, r.entries, metaRef.current)
    if (!lg.entries.length) { bump(); return null }   // no se grabó nada: no hay registro que guardar
    setLogState(lg); bump()
    return lg
  }, [])

  // ── reproducir ──
  const finishPlay = useCallback(() => {
    const p = playing.current
    if (!p) return
    clearTimeout(p.timer); playing.current = null
    const cur = objRef.current
    if (cur !== p.snapshot) { past.current.push({ before: p.snapshot, after: cur, label: 'Reproducir construcción', key: null, t: 0 }); future.current = [] }
    bump()
  }, [])

  const play = useCallback((lg, speed = 1) => {
    if (rec.current || !lg?.entries) return
    if (playing.current) finishPlay()
    const entries = lg.entries
    const p = { snapshot: objRef.current, index: 0, total: entries.length, timer: 0 }
    playing.current = p
    show(sanitizeObjects(lg.start)); bump()
    const step = () => {
      if (playing.current !== p) return
      const e = entries[p.index++]
      show(applyOps(objRef.current, e.ops))
      const nx = entries[p.index]
      if (!nx) { p.timer = setTimeout(finishPlay, 400); return }
      p.timer = setTimeout(step, Math.min(MAX_GAP, Math.max(0, nx.ms - e.ms)) / speed)
    }
    if (entries.length) p.timer = setTimeout(step, 400); else finishPlay()
  }, [finishPlay])

  const setLog = useCallback((lg) => setLogState(lg), [])
  useEffect(() => () => { if (playing.current) clearTimeout(playing.current.timer) }, [])

  const topPast = past.current[past.current.length - 1], topFuture = future.current[future.current.length - 1]
  return {
    objects, setObjects, loadObjects, settleObjects, loadRev: loadRev.current,
    undo, redo, canUndo: !!topPast, canRedo: !!topFuture, undoLabel: topPast?.label ?? '', redoLabel: topFuture?.label ?? '',
    recent: past.current.slice(-8).reverse().map((e) => e.label),
    startRec, stopRec, recording: !!rec.current, recCount: rec.current?.entries.length ?? 0,
    log, setLog,
    play, stopPlay: finishPlay, replaying: !!playing.current, progress: { index: playing.current?.index ?? 0, total: playing.current?.total ?? 0 },
  }
}
