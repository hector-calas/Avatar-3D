import { useState } from 'react'
import { EMAIL_RE, addEmail, resendVerification } from '../state/account.js'

import { t, N_ } from '../i18n.js'
// Aviso del correo dentro de la aplicación (spec: docs/transversal/cuentas_y_datos.md §2). Tres casos, solo para jugadores con cuenta:
//  · acaba de abrir el enlace de confirmación → «Correo confirmado» (o «el enlace no vale»);
//  · cuenta anterior al correo (sin correo) → pide uno y envía el enlace;
//  · correo sin confirmar → recuerda confirmarlo y permite reenviar el enlace.
// Con el correo confirmado no se muestra nada. Sin servidor o en modo administrador tampoco.
const MSG = { 409: N_('Ese correo ya tiene otra cuenta.'), 422: N_('Escribe un correo válido.'), 429: N_('Demasiados intentos; espera un rato.') }

export default function EmailBanner({ session, notice, onDismiss }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState(null)   // null | 'busy' | 'sent' | texto de error
  const [hidden, setHidden] = useState(false)
  if (notice) {
    const ok = notice.kind === 'verified'
    return (
      <div className={'mail-banner ' + (ok ? 'ok' : 'warn')} role="status">
        {ok ? t('✓ Correo confirmado. Ya puedes crear y comerciar objetos y recuperar tu contraseña.') : t('El enlace de confirmación no es válido o ha caducado. Pide uno nuevo desde este aviso.')}
        <button type="button" onClick={onDismiss} aria-label={t('Cerrar')}>×</button>
      </div>
    )
  }
  if (!session || session.mode !== 'player' || session.verified !== false || hidden) return null
  const sin = !session.email
  const enviar = async (e) => {
    e?.preventDefault()
    if (sin && !EMAIL_RE.test(email.trim())) return setState(N_('Escribe un correo válido.'))
    setState('busy')
    const r = await (sin ? addEmail(email.trim()) : resendVerification())
    setState(r.ok ? 'sent' : MSG[{ email: 422, takenMail: 409, wait: 429 }[r.error]] ?? (sin ? N_('No se pudo enviar. Inténtalo de nuevo.') : N_('No se pudo enviar. Si pasó más de una hora desde el registro, tu correo pudo quedar libre: recarga la página y añádelo de nuevo.')))
  }
  return (
    <div className="mail-banner warn" role="status">
      {state === 'sent' ? t('Listo: te hemos escrito un enlace de confirmación. Revisa tu correo (y la carpeta de spam).') : sin ? <form onSubmit={enviar} noValidate>{t('Añade tu correo para poder recuperar tu contraseña:')} <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" maxLength={254} /> <button type="submit" disabled={state === 'busy'}>{t('Enviar enlace')}</button></form> : <>{t('Confirma tu correo ({correo}) con el enlace que te enviamos (caduca en una hora; si no, el correo queda libre para otra persona).', { correo: session.email })} <button type="button" onClick={enviar} disabled={state === 'busy'}>{t('Reenviar enlace')}</button></>}
      {state && state !== 'sent' && state !== 'busy' && <span className="mail-err"> {t(state)}</span>}
      <button type="button" className="x" onClick={() => setHidden(true)} aria-label={t('Cerrar')}>×</button>
    </div>
  )
}
