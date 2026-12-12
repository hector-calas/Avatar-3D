import { useEffect, useState } from 'react'
import { loadLibrary, fetchAsEvent } from '../state/library.js'
import { whoami } from '../state/account.js'
import { myCollection, modelAsEvent, onChange } from '../state/market.js'

import { t } from '../i18n.js'
// Lo que está en el mercado (avatares, vestuario, piezas y escenas) se abre desde «Mi colección», que es lo que el jugador tiene impreso en su cuenta.
// Lo demás (posturas, secuencias, registros) sigue en la biblioteca de ejemplos del despliegue hasta que tenga su categoría en el mercado.
const MARKET_KINDS = new Set(['avatar', 'outfit', 'piece', 'scene'])

export default function Library(props) {
  return MARKET_KINDS.has(props.kind) ? <Collection {...props} /> : <ExampleLibrary {...props} />
}

/** «☁ Mi colección»: los ejemplares del jugador de un tipo; al elegir uno se entrega a `onPick` como si se hubiera cargado desde el disco. Sin sesión no aparece. */
function Collection({ kind, onPick }) {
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
  const text = q.trim().toLowerCase()
  const shown = text ? items.filter((e) => e.nombre.toLowerCase().includes(text)) : items
  return (
    <div className="lib">
      <button className={'chip' + (open ? ' on' : '')} onClick={() => setOpen((v) => !v)} aria-expanded={open}>☁ {t('Mi colección')} ({items.length})</button>
      {open && (
        <div className="lib-box">
          {items.length > 8 && <input type="text" value={q} placeholder={t('buscar…')} onChange={(e) => setQ(e.target.value)} />}
          <div className="lib-list">
            <div className="chips">
              {shown.map((e) => <button key={e.serie} className="chip" disabled={!!busy} title={`${e.id} · #${e.serie}`} onClick={() => pick(e)}>{busy === e.id ? '…' : e.nombre}</button>)}
            </div>
            {!items.length && <div className="fine-title">{t('Aún no tienes nada de esto: búscalo en la pestaña Mercado.')}</div>}
            {items.length > 0 && !shown.length && <div className="fine-title">{t('Nada coincide.')}</div>}
          </div>
          {err && <span className="err">{err}</span>}
        </div>
      )}
    </div>
  )
}

/**
 * «☁ Biblioteca»: lista los archivos de ejemplo de un tipo (`kind`) que acompañan a la aplicación desplegada y, al elegir uno,
 * se lo entrega a `onPick` como si se hubiera cargado desde el disco (el mismo lector de siempre). No aparece si no hay índice.
 */
function ExampleLibrary({ kind, onPick, title = 'Biblioteca' }) {
  const [items, setItems] = useState(null)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => { let on = true; loadLibrary().then((all) => { if (on) setItems(all.filter((e) => e.t === kind)) }); return () => { on = false } }, [kind])
  if (!items || !items.length) return null

  const pick = async (e) => {
    setErr(''); setBusy(e.p)
    try { onPick(await fetchAsEvent(e.p)) } catch { setErr(t('No se pudo bajar el archivo')) } finally { setBusy('') }
  }
  const text = q.trim().toLowerCase()
  const shown = text ? items.filter((e) => (e.n + ' ' + e.p).toLowerCase().includes(text)) : items
  const groups = new Map()
  for (const e of shown) {
    const parts = e.p.split('/'); const g = parts.length > 2 ? parts.slice(1, -1).join(' / ') : ''
    if (!groups.has(g)) groups.set(g, [])
    groups.get(g).push(e)
  }

  return (
    <div className="lib">
      <button className={'chip' + (open ? ' on' : '')} onClick={() => setOpen((v) => !v)} aria-expanded={open}>☁ {t(title)} ({items.length})</button>
      {open && (
        <div className="lib-box">
          {items.length > 8 && <input type="text" value={q} placeholder="buscar…" onChange={(e) => setQ(e.target.value)} />}
          <div className="lib-list">
            {[...groups].map(([g, list]) => (
              <div key={g}>
                {g && <div className="fine-title">{g.replace(/_/g, ' ')}</div>}
                <div className="chips">
                  {list.map((e) => <button key={e.p} className="chip" disabled={!!busy} title={e.p} onClick={() => pick(e)}>{busy === e.p ? '…' : e.n}</button>)}
                </div>
              </div>
            ))}
            {!shown.length && <div className="fine-title">{t('Nada coincide.')}</div>}
          </div>
          {err && <span className="err">{t(err)}</span>}
        </div>
      )}
    </div>
  )
}
