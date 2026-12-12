import { useEffect, useState } from 'react'
import { loadLibrary, fetchAsEvent } from '../state/library.js'

import { t } from '../i18n.js'
/**
 * «☁ Biblioteca»: lista los archivos de ejemplo de un tipo (`kind`) que acompañan a la aplicación desplegada y, al elegir uno,
 * se lo entrega a `onPick` como si se hubiera cargado desde el disco (el mismo lector de siempre). No aparece si no hay índice.
 */
export default function Library({ kind, onPick, title = 'Biblioteca' }) {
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
