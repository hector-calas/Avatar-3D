import { useCallback, useEffect, useState } from 'react'
import { EMAIL_RE, addEmail, resendVerification, whoami } from '../state/account.js'
import { useLang } from '../i18n.js'
import './home.css'

// Pantalla intermedia «Confirma tu correo» (spec: docs/transversal/cuentas_y_datos.md §2.2): un jugador con cuenta no entra a la aplicación
// hasta confirmar el correo con el enlace que se le envía. Se muestra tras registrarse o entrar con un correo sin confirmar. Mientras está
// abierta pregunta cada pocos segundos quién es: al confirmar desde otra pestaña o dispositivo, continúa sola. Sin correo (cuenta anterior al
// correo obligatorio, o su reserva caducó) pide uno; con un correo mal escrito se puede sustituir mientras no esté confirmado.
const ERR = { email: 'errEmail', takenMail: 'errTakenMail', wait: 'errWait', net: 'errNet' }

export default function ConfirmGate({ session, onSession, onExit }) {
  const { t } = useLang()
  const [email, setEmail] = useState('')
  const [change, setChange] = useState(false)
  const [msg, setMsg] = useState(null)         // { kind: 'ok' | 'err', key }
  const [busy, setBusy] = useState(false)
  const has = !!session.email

  const refresh = useCallback(async (manual) => {
    const u = await whoami()
    if (!u) return
    if (u.verificado) onSession({ mode: 'player', code: u.codigo, name: u.nombre, email: u.correo, verified: true }, true)
    else if (u.correo !== session.email) onSession({ ...session, email: u.correo, verified: false }, false)   // su reserva caducó (o se confirmó otro cambio)
    else if (manual) setMsg({ kind: 'err', key: 'gateNot' })
  }, [onSession, session])

  useEffect(() => {
    const id = setInterval(() => refresh(false), 5000)
    const onFocus = () => refresh(false)
    window.addEventListener('focus', onFocus)
    return () => { clearInterval(id); window.removeEventListener('focus', onFocus) }
  }, [refresh])

  const send = async (e) => {
    e?.preventDefault()
    const nuevo = !has || change
    if (nuevo && !EMAIL_RE.test(email.trim())) return setMsg({ kind: 'err', key: 'errEmail' })
    setBusy(true); setMsg(null)
    const r = await (nuevo ? addEmail(email.trim()) : resendVerification())
    setBusy(false)
    if (r.ok) {
      setMsg({ kind: 'ok', key: 'gateOk' }); setChange(false); setEmail('')
      if (nuevo) onSession({ ...session, email: r.ok.correo ?? email.trim(), verified: false }, false)
    } else if (ERR[r.error]) setMsg({ kind: 'err', key: ERR[r.error] })
    else { setMsg({ kind: 'err', key: 'errServer' }); refresh(false) }   // p. ej. el correo quedó libre entre tanto: se vuelve a pedir
  }

  return (
    <div className="home gate">
      <form className="home-card gate-card" onSubmit={send} noValidate>
        <h2>{t('gateTitle')}</h2>
        {has && !change
          ? <><p className="home-note gate-text">{t('gateSent').replace('{email}', session.email)}</p><p className="home-note">{t('gateSpam')}</p></>
          : <p className="home-note gate-text">{t('gateNeed')}</p>}
        {(!has || change) && <label>{t('email')}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} autoFocus /></label>}
        {msg && <p className={msg.kind === 'ok' ? 'home-note gate-ok' : 'home-err'} role="status">{t(msg.key)}</p>}
        {has && !change
          ? <>
              <button className="home-btn primary" type="button" onClick={() => refresh(true)} disabled={busy}>{t('gateCheck')}</button>
              <button className="home-btn" type="submit" disabled={busy}>{t('gateResend')}</button>
              <button type="button" className="home-link" onClick={() => { setChange(true); setMsg(null) }}>{t('gateWrong')}</button>
            </>
          : <button className="home-btn primary" type="submit" disabled={busy}>{t('gateSend')}</button>}
        <button type="button" className="home-link" onClick={onExit}>{t('gateExit')}</button>
      </form>
    </div>
  )
}
