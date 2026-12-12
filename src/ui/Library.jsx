import { useEffect, useState } from 'react'
import { whoami } from '../state/account.js'
import { myCollection, modelAsEvent, deleteOwn, onChange } from '../state/market.js'

import { t } from '../i18n.js'
/**
 * «☁ Mi colección»: lo que el jugador tiene en su cuenta de un tipo (`kind`): lo que obtuvo en el mercado y lo que guardó él mismo. Al elegir un modelo
 * se le entrega a `onPick` como si se hubiera cargado desde el disco (el mismo lector de siempre). Lo propio se puede borrar con ✕. Sin sesión no aparece.
 * Tipos: avatar, outfit, piece, scene, posture, sequence, build-log, emotion, script (spec docs/transversal/mercado.md). `label` cambia el rótulo del botón.
 */
export default function Library({ kind, onPick, label = null }) {
  const [items, setItems] = useState(null)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const load = () => whoami().then((u) => (u ? myCollection(kind) : null)).then((r) => setItems(r?.ok ? r.ok.items : null))
  useEffect(() => { load(); return onChange(load) }, [kind])   // eslint-disable-line react-hooks/exhaustive-deps
  if (!items) return null
  const pick = async (e) => {
    setErr(''); setBusy(e.id)
    try { onPick(await modelAsEvent(e.id, e.nombre)) } catch { setErr(t('No se pudo abrir el modelo')) } finally { setBusy('') }
  }
  const del = async (e) => {
    if (!window.confirm(t('¿Borrar «{n}» de tu colección? No se puede deshacer.', { n: e.nombre }))) return
    const r = await deleteOwn(e.id)
    if (r.ok) load(); else setErr(t('No se pudo borrar'))
  }
  const text = q.trim().toLowerCase()
  const shown = text ? items.filter((e) => e.nombre.toLowerCase().includes(text)) : items
  return (
    <div className="lib">
      <button className={'chip' + (open ? ' on' : '')} onClick={() => setOpen((v) => !v)} aria-expanded={open}>☁ {t(label ?? 'Mi colección')} ({items.length})</button>
      {open && (
        <div className="lib-box">
          {items.length > 8 && <input type="text" value={q} placeholder={t('buscar…')} onChange={(e) => setQ(e.target.value)} />}
          <div className="lib-list">
            <div className="chips">
              {shown.map((e) => (
                <span key={e.serie} className="lib-item">
                  <button className="chip" disabled={!!busy} title={`${e.id} · #${e.serie}`} onClick={() => pick(e)}>{busy === e.id ? '…' : e.nombre}</button>
                  {e.propio && <button className="chip" aria-label={t('Borrar {nombre}', { nombre: e.nombre })} onClick={() => del(e)}>✕</button>}
                </span>
              ))}
            </div>
            {!items.length && <div className="fine-title">{t('Aún no tienes nada de esto: guárdalo desde aquí o búscalo en la pestaña Mercado.')}</div>}
            {items.length > 0 && !shown.length && <div className="fine-title">{t('Nada coincide.')}</div>}
          </div>
          {err && <span className="err">{err}</span>}
        </div>
      )}
    </div>
  )
}
