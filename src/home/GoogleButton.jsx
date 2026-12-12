import { useEffect, useRef, useState } from 'react'
import { googleLogin } from '../state/account.js'
import { legalUrl } from '../i18n.js'

// «Entrar con Google» (C3). El script de Google se carga solo si el servidor tiene Client ID (/api/salud → google) y solo al abrir el formulario.
// El servidor verifica el token; si la cuenta es nueva responde { falta: 'nombre' } y aquí se pide el nombre y la aceptación de las condiciones.
const SRC = 'https://accounts.google.com/gsi/client'
let loading = null
function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script')
    s.src = SRC; s.async = true; s.onload = res; s.onerror = () => { loading = null; rej(new Error('gsi')) }
    document.head.appendChild(s)
  })
  return loading
}

export default function GoogleButton({ clientId, t, lang, onDone }) {
  const box = useRef(null)
  const [cred, setCred] = useState(null)          // credencial pendiente de nombre y aceptación
  const [info, setInfo] = useState(null)          // { correo } de la cuenta nueva
  const [name, setName] = useState(''), [ok, setOk] = useState(false)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)

  const send = async (credential, nombre, acepto) => {
    setBusy(true); setErr('')
    const r = await googleLogin(credential, nombre, acepto)
    setBusy(false)
    if (r.ok?.falta === 'nombre') { setCred(credential); setInfo(r.ok); return }
    if (r.ok) return onDone({ mode: 'player', code: r.ok.codigo, name: r.ok.nombre, email: r.ok.correo, verified: r.ok.verificado })
    setErr({ taken: 'errTaken', name: 'errName', terms: 'errTerms', wait: 'errWait', suspended: 'errSuspended', creds: 'errGoogle', net: 'errNet' }[r.error] ?? 'errServer')
  }

  useEffect(() => {
    let live = true
    loadGsi().then(() => {
      if (!live || !box.current) return
      window.google.accounts.id.initialize({ client_id: clientId, callback: (resp) => send(resp.credential), ux_mode: 'popup' })
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: lang, width: 280 })
    }).catch(() => live && setErr('errGoogleLoad'))
    return () => { live = false }
  }, [clientId, lang])   // eslint-disable-line react-hooks/exhaustive-deps

  if (cred) {
    return (
      <div className="home-google-new">
        <p className="home-note">{t('googleNew').replace('{email}', info?.correo ?? '')}</p>
        <label>{t('name')}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoFocus /></label>
        <label className="home-check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> <span>{t('acceptPre')} <a href={legalUrl('condiciones', lang)} target="_blank" rel="noopener">{t('terms')}</a> {t('acceptAnd')} <a href={legalUrl('privacidad', lang)} target="_blank" rel="noopener">{t('privacy')}</a></span></label>
        {err && <p className="home-err" role="alert">{t(err)}</p>}
        <button type="button" className="home-btn primary" disabled={busy || !ok || !name.trim()} onClick={() => send(cred, name.trim(), ok)}>{busy ? t('working') : t('create')}</button>
      </div>
    )
  }
  return (
    <div className="home-google">
      <div className="home-or"><span>{t('or')}</span></div>
      <div ref={box} className="home-google-btn" />
      {err && <p className="home-err" role="alert">{t(err)}</p>}
    </div>
  )
}
