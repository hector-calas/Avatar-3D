import { useEffect, useState } from 'react'
import { whoami } from '../state/account.js'
import { serializeScene, parseScene } from '../state/sceneFile.js'
import { listWorlds, getWorld, saveNewWorld, updateWorld, deleteWorld, WORLD_ERRORS } from '../state/worlds.js'

/** «Mis mundos»: las escenas guardadas en la cuenta del jugador (no en un archivo). Solo con sesión de jugador y servidor.
 *  Guardar con un nombre que ya existe lo actualiza (con la versión leída: si cambió en otro sitio, avisa en vez de pisarlo). */
export default function MyWorlds({ scene, onLoad, setName }) {
  const [on, setOn] = useState(false)       // hay cuenta de jugador
  const [list, setList] = useState(null)
  const [name, setNameLocal] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const refresh = async () => { const r = await listWorlds(); if (r.ok) setList(r.ok.mundos); else setMsg(WORLD_ERRORS[r.error]) }
  useEffect(() => { whoami().then((u) => { if (u) { setOn(true); refresh() } }) }, [])   // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return null

  const save = async () => {
    const n = name.trim()
    if (!n) return setMsg('Escribe un nombre para el mundo.')
    setBusy(true); setMsg('')
    const data = serializeScene(scene, n)
    const hit = list?.find((w) => w.nombre.toLowerCase() === n.toLowerCase())
    let r
    if (hit) {
      if (!window.confirm(`Ya tienes un mundo «${hit.nombre}». ¿Sustituirlo por la escena actual?`)) { setBusy(false); return }
      r = await updateWorld(hit.id, data, hit.version)
    } else r = await saveNewWorld(n, data)
    setBusy(false)
    if (r.ok) { setMsg(`Guardado «${n}» en tu cuenta`); setNameLocal(''); refresh() } else { setMsg(WORLD_ERRORS[r.error] ?? WORLD_ERRORS.server); if (r.error === 'conflict') refresh() }
  }
  const open = async (w) => {
    setBusy(true); const r = await getWorld(w.id); setBusy(false)
    const parsed = r.ok && parseScene(r.ok.datos)
    if (!parsed) return setMsg(r.ok ? 'La escena guardada no es válida.' : WORLD_ERRORS[r.error])
    onLoad(parsed); setName?.(w.nombre); setNameLocal(w.nombre); setMsg(`Abierto «${w.nombre}»`)
  }
  const del = async (w) => {
    if (!window.confirm(`¿Borrar el mundo «${w.nombre}» de tu cuenta? No se puede deshacer.`)) return
    const r = await deleteWorld(w.id)
    if (r.ok) { setMsg(`Borrado «${w.nombre}»`); refresh() } else setMsg(WORLD_ERRORS[r.error])
  }
  return (
    <>
      <div className="fine-title">Mis mundos (en tu cuenta)</div>
      <input type="text" value={name} placeholder="nombre del mundo" maxLength={60} onChange={(e) => setNameLocal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
      <div className="save"><button className="chip on" disabled={busy} onClick={save}>☁ Guardar en mi cuenta</button></div>
      {list && list.length === 0 && <div className="fine-title">Aún no tienes mundos guardados.</div>}
      {list && list.map((w) => (
        <div className="save" key={w.id}>
          <button className="chip" disabled={busy} onClick={() => open(w)} title={`${Math.round(w.bytes / 1024)} KB · versión ${w.version}`}>{w.nombre}</button>
          <button className="chip" disabled={busy} onClick={() => del(w)} aria-label={`Borrar ${w.nombre}`}>✕</button>
        </div>
      ))}
      {msg && <span className="err">{msg}</span>}
    </>
  )
}
