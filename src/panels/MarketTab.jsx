import { useEffect, useState } from 'react'
import Section from '../ui/Section.jsx'
import { whoami } from '../state/account.js'
import { KINDS, listMarket, getModel, obtain, announceChange, onChange, MARKET_ERRORS } from '../state/market.js'

import { t, tn } from '../i18n.js'
/** Una ficha del catálogo: nombre, autor y tirada; al pulsarla muestra qué incluye y qué te falta; «Obtener» imprime el ejemplar en tu cuenta. */
function Card({ item, signedIn, onDone, onMsg }) {
  const [open, setOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [busy, setBusy] = useState(false)
  const [mine, setMine] = useState(item.tengo)
  useEffect(() => setMine(item.tengo), [item.tengo])
  const toggle = async () => {
    setOpen((v) => !v)
    if (!detail) { const r = await getModel(item.id); if (r.ok) setDetail(r.ok) }
  }
  const get = async () => {
    setBusy(true); onMsg('')
    const r = await obtain(item.id)
    setBusy(false)
    if (!r.ok) return onMsg(t(MARKET_ERRORS[r.error]))
    setMine(true); setDetail(null); announceChange(); onDone?.()
    const extra = r.ok.impresos.length
    onMsg(r.ok.ya ? t('Ya tenías «{n}».', { n: item.nombre })
      : (extra ? tn('Obtenido «{n}» y {k} pieza que necesita.', 'Obtenido «{n}» y {k} piezas que necesita.', extra, { n: item.nombre, k: extra }) : t('Obtenido «{n}».', { n: item.nombre }))
      + (r.ok.faltan.length ? ' ' + tn('Falta {k} que está agotado.', 'Faltan {k} que están agotados.', r.ok.faltan.length, { k: r.ok.faltan.length }) : ''))
  }
  const run = item.edicion ? t('Edición limitada: {i}/{n}', { i: Math.min(item.impresos, item.edicion), n: item.edicion }) : ''
  return (
    <div className="market-card">
      <div className="save">
        <button className="chip" aria-expanded={open} onClick={toggle} title={item.id}>{item.nombre}</button>
        {mine ? <span className="fine-title">{t('✓ Lo tienes')}</span>
          : <button className="chip on" disabled={busy || !signedIn || item.agotado} onClick={get}>{item.agotado ? t('Agotado') : busy ? '…' : t('Obtener')}</button>}
      </div>
      {open && (
        <div className="fine-title">
          <div>{t('Autor: {a}', { a: item.autor === 'sistema' ? t('Avatar 3D') : item.autor })}{run && ' · ' + run}</div>
          {item.descripcion && <div>{item.descripcion}</div>}
          {detail && detail.requiere.length > 0 && (
            <div>
              {t('Incluye:')}
              {detail.requiere.map((d) => (
                <div key={d.id}>· {d.nombre}{d.veces > 1 ? ` ×${d.veces}` : ''} — {d.tengo ? t('ya lo tienes') : d.disponible ? t('se añade al obtener') : t('no disponible: saldrá como marcador')}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** El catálogo de un tipo, con búsqueda. Se monta al abrir la sección. */
function MarketList({ tipo, signedIn, onMsg }) {
  const [items, setItems] = useState(null)
  const [more, setMore] = useState(false)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [page, setPage] = useState(0)
  const load = async (p, text, add) => {
    const r = await listMarket(tipo, text, p)
    if (!r.ok) return setErr(t(MARKET_ERRORS[r.error]))
    setErr(''); setMore(r.ok.hay_mas); setPage(p)
    setItems((prev) => (add && prev ? [...prev, ...r.ok.items] : r.ok.items))
  }
  useEffect(() => { const h = setTimeout(() => load(0, q.trim(), false), q ? 250 : 0); return () => clearTimeout(h) }, [tipo, q])   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => onChange(() => load(0, q.trim(), false)), [tipo, q])   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <input type="text" value={q} placeholder={t('buscar…')} maxLength={60} onChange={(e) => setQ(e.target.value)} />
      {items && items.map((it) => <Card key={it.id} item={it} signedIn={signedIn} onMsg={onMsg} />)}
      {items && !items.length && <div className="fine-title">{t('Nada coincide.')}</div>}
      {more && <div className="save"><button className="chip" onClick={() => load(page + 1, q.trim(), true)}>{t('Ver más')}</button></div>}
      {err && <span className="err">{err}</span>}
    </>
  )
}

/** Pestaña Mercado: el catálogo del servidor por tipos. Lo obtenido pasa a «Mi colección» de cada pestaña. */
export default function MarketTab() {
  const [signedIn, setSignedIn] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { whoami().then((u) => setSignedIn(!!u)) }, [])
  return (
    <>
      <div className="fine-title">{signedIn
        ? t('Obtener un modelo lo imprime en tu cuenta con su número de serie. Con un ejemplar lo usas cuantas veces quieras. Lo que obtienes aparece en «Mi colección» de cada pestaña.')
        : t('Puedes ver el catálogo, pero para obtener modelos tienes que entrar con tu cuenta.')}</div>
      {msg && <span className="err">{msg}</span>}
      {KINDS.map(([tipo, title]) => (
        <Section key={tipo} title={title} defaultOpen={false}>
          <MarketList tipo={tipo} signedIn={signedIn} onMsg={setMsg} />
        </Section>
      ))}
    </>
  )
}
