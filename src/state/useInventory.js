import { useCallback, useEffect, useRef, useState } from 'react'
import { readJson, writeJson } from './storage.js'

// ─────────────────────────────────────────────────────────────────────────────
// Inventario del jugador (hoy: el arsenal de islas capturadas). La copia buena vive en el SERVIDOR (backend/servidor.py: un archivo
// por jugador); aquí se carga al abrir y se guarda sola, unos 0,3 s después de cada cambio. El navegador guarda además una copia
// (localStorage) solo para poder trabajar sin servidor: si falla, el inventario queda marcado «pendiente» y se envía en cuanto
// vuelve (al abrir, o a los 8 s). Spec: docs/transversal/inventario.md.
//
// Cada objeto: { uid, creator?, owner?, params, color, color2 }. `uid` lo pone el cliente al capturar; `creator` y `owner` los fija
// el servidor y no se pueden falsificar desde aquí.
// ─────────────────────────────────────────────────────────────────────────────

export const PLAYER = 'local'   // el jugador del modo administrador (sin cuenta); con cuenta, el servidor lo saca de la sesión
const CACHE = 'avatar3d.inventory.cache', OLD_KEY = 'avatar3d.arsenal'
const URL_INV = '/api/yo/inventario'   // el jugador es el de la cookie de sesión, no va en la ruta
const DEBOUNCE = 300, RETRY = 8000, TIMEOUT = 5000

/** Identificador propio de un objeto del inventario. */
export const newUid = () => 'is_' + (globalThis.crypto?.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : Math.random().toString(36).slice(2, 18).padEnd(16, '0'))

const clean = (q) => (q && typeof q.uid === 'string' && q.params && typeof q.params === 'object' && typeof q.params.size === 'number' && typeof q.params.thick === 'number'
  ? { uid: q.uid, ...(q.creator ? { creator: q.creator } : {}), ...(q.owner ? { owner: q.owner } : {}), params: q.params, color: typeof q.color === 'string' ? q.color : '#6f9a4e', color2: typeof q.color2 === 'string' ? q.color2 : '#7d6e60' }
  : null)

/** Copia local: la propia, o (una vez) la del arsenal antiguo, que no tenía uid. */
function readCache(owner) {
  const key = owner === PLAYER ? CACHE : `${CACHE}.${owner}`      // una copia por jugador: la de otra cuenta de este navegador no se mezcla
  const c = readJson(key, null)
  if (c && Array.isArray(c.items)) return { items: c.items.map(clean).filter(Boolean), dirty: !!c.dirty, base: Array.isArray(c.base) ? c.base.filter((u) => typeof u === 'string') : null }
  const old = owner === PLAYER ? readJson(OLD_KEY, {}).items : null
  if (Array.isArray(old) && old.length) return { items: old.map((q) => clean({ ...q, uid: newUid() })).filter(Boolean), dirty: true, base: null }
  return { items: [], dirty: false, base: [] }
}

async function call(method, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT)
  try {
    const r = await fetch(URL_INV, { method, signal: ctl.signal, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    const j = await r.json()
    if (!Array.isArray(j.items)) throw new Error('respuesta no válida')   // p. ej. un servidor estático que devuelve la página
    return j.items.map(clean).filter(Boolean)
  } finally { clearTimeout(t) }
}

/**
 * [items, setItems, status]. `setItems` acepta un valor o una función, como el de useState.
 * status: 'cargando' | 'ok' (guardado en el servidor) | 'pendiente' (cambios aún sin enviar) | 'sin-servidor' (se reintenta).
 */
export function useInventory(owner = PLAYER) {
  const init = useRef(null); if (!init.current) init.current = readCache(owner)
  const [items, setState] = useState(init.current.items)
  const [status, setStatus] = useState('cargando')
  const base = useRef(init.current.base)   // uids que el servidor tenía la última vez que se sincronizó (null = no se sabe)
  const ref = useRef(init.current.items), dirty = useRef(init.current.dirty), loaded = useRef(false)
  const synced = useRef(false)   // ¿se ha visto ya el estado del servidor en esta sesión?
  const timer = useRef(0), saving = useRef(false), again = useRef(false), alive = useRef(true)

  const cache = () => writeJson(owner === PLAYER ? CACHE : `${CACHE}.${owner}`, { v: 1, items: ref.current, dirty: dirty.current, base: base.current })

  const flush = useCallback(async () => {
    if (saving.current) { again.current = true; return }
    saving.current = true; again.current = false
    try {
      // Si este navegador trabajó sin ver al servidor, NO se le pisa lo que tenga: se une. Lo que el servidor tiene y no está aquí
      // se conserva salvo que estuviera ya en la última sincronización (entonces se borró aquí a propósito).
      if (!synced.current) {
        const server = await call('GET'), mine = new Set(ref.current.map((q) => q.uid)), was = new Set(base.current ?? [])
        const extra = server.filter((q) => !mine.has(q.uid) && !was.has(q.uid))
        if (extra.length) { ref.current = [...ref.current, ...extra]; setState(ref.current) }
      }
      const sent = ref.current
      const saved = await call('PUT', { items: sent })
      synced.current = true; base.current = saved.map((q) => q.uid)
      if (!alive.current) return
      if (ref.current === sent && !again.current) {   // nada cambió mientras tanto: se adopta lo que devuelve el servidor (creator y owner)
        ref.current = saved; setState(saved); dirty.current = false; setStatus('ok')
      } else { setStatus('pendiente') }
      cache()
    } catch {
      if (!alive.current) return
      setStatus('sin-servidor'); dirty.current = true; cache()
      clearTimeout(timer.current); timer.current = setTimeout(flush, RETRY)
      saving.current = false; return
    }
    saving.current = false
    if (again.current || dirty.current) { clearTimeout(timer.current); timer.current = setTimeout(flush, DEBOUNCE) }
  }, [])

  // al abrir: lo del servidor manda, salvo que haya cambios locales sin enviar (esos se envían)
  useEffect(() => {
    alive.current = true
    call('GET').then((server) => {
      if (!alive.current) return
      loaded.current = true
      if (dirty.current) { setStatus('pendiente'); flush() } else { ref.current = server; setState(server); base.current = server.map((q) => q.uid); synced.current = true; setStatus('ok'); cache() }
    }).catch(() => {
      if (!alive.current) return
      loaded.current = true; setStatus('sin-servidor')
      clearTimeout(timer.current); timer.current = setTimeout(() => { if (dirty.current || !loaded.current) flush(); else call('GET').then((s) => { if (!dirty.current) { ref.current = s; setState(s); base.current = s.map((q) => q.uid); synced.current = true; setStatus('ok'); cache() } else flush() }).catch(() => {}) }, RETRY)
    })
    return () => { alive.current = false; clearTimeout(timer.current) }
  }, [flush])   // eslint-disable-line react-hooks/exhaustive-deps -- `owner` no cambia mientras dura la sesión (Root vuelve a montar la app)

  const setItems = useCallback((u) => {
    const next = typeof u === 'function' ? u(ref.current) : u
    if (next === ref.current) return
    ref.current = next; setState(next); dirty.current = true; cache()
    setStatus((s) => (s === 'sin-servidor' ? s : 'pendiente'))
    clearTimeout(timer.current); timer.current = setTimeout(flush, DEBOUNCE)
  }, [flush])

  return [items, setItems, status]
}
