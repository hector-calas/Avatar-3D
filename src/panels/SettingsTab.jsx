import { useEffect, useState } from 'react'
import Section from '../ui/Section.jsx'
import { BUILD, buildLabel } from '../buildInfo.js'
import { LANGS, legalUrl, useLang, N_ } from '../i18n.js'
import { serverInfo, whoami, changePassword, changeEmail, deleteAccount, EMAIL_RE, MIN_PASS } from '../state/account.js'

import { t } from '../i18n.js'
const MSG = { creds: 'La contraseña actual no es correcta.', pass: N_('La contraseña nueva debe tener al menos {min} caracteres y no ser de las más comunes.'), email: 'Escribe un correo válido.', takenMail: 'Ese correo ya tiene una cuenta.', name: 'El nombre no coincide.', wait: 'Demasiados intentos. Espera un momento.', net: 'Sin conexión con el servidor.', server: 'El servidor no pudo atender la petición.' }

/** Seguridad (cambiar la contraseña y el correo) y Mis datos (descargarlos y borrar la cuenta). Solo jugadores con cuenta. */
function Security({ session, onExit, hasPass }) {
  const [open, setOpen] = useState('')            // '' | 'pass' | 'mail' | 'del'
  const [a, setA] = useState(''), [b, setB] = useState(''), [c, setC] = useState('')
  const [msg, setMsg] = useState(''), [bad, setBad] = useState(false), [busy, setBusy] = useState(false)
  const pick = (k) => { setOpen(open === k ? '' : k); setA(''); setB(''); setC(''); setMsg(''); setBad(false) }
  const run = async (fn, okMsg, after) => {
    setBusy(true); const r = await fn(); setBusy(false)
    if (r.ok) { setBad(false); setMsg(okMsg); after?.() } else { setBad(true); setMsg(MSG[r.error] ?? MSG.server) }
  }
  const savePass = () => b.length < MIN_PASS ? (setBad(true), setMsg(t(MSG.pass, { min: MIN_PASS }))) : b !== c ? (setBad(true), setMsg(t('Las contraseñas no coinciden.'))) : run(() => changePassword(a, b), t('Contraseña cambiada. Las demás sesiones se han cerrado.'), () => { setA(''); setB(''); setC('') })
  const saveMail = () => !EMAIL_RE.test(b.trim()) ? (setBad(true), setMsg(MSG.email)) : run(() => changeEmail(a, b.trim()), t('Listo: te hemos enviado un enlace al correo nuevo. Hasta confirmarlo, la cuenta queda sin confirmar.'), () => setTimeout(() => location.reload(), 1800))
  const del = () => run(() => deleteAccount(hasPass ? { clave: a } : { nombre: a }), t('Cuenta eliminada.'), () => setTimeout(() => location.reload(), 600))
  return (
    <>
      <Section title={t('Seguridad')}>
        {hasPass === false && <p className="acct-note">{t('Tu cuenta entra con Google, sin contraseña. Para añadir una, usa «¿Olvidaste tu contraseña?» en la página de inicio.')}</p>}
        {hasPass !== false && <button className="base-btn" onClick={() => pick('pass')} aria-expanded={open === 'pass'}>{t('Cambiar la contraseña')}</button>}
        {open === 'pass' && (
          <form className="acct-form" onSubmit={(e) => { e.preventDefault(); savePass() }}>
            <label>{t('Contraseña actual')}<input type="password" value={a} onChange={(e) => setA(e.target.value)} autoComplete="current-password" /></label>
            <label>{t('Contraseña nueva')}<input type="password" value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" /></label>
            <label>{t('Repite la nueva')}<input type="password" value={c} onChange={(e) => setC(e.target.value)} autoComplete="new-password" /></label>
            <button className="base-btn" disabled={busy || !a}>{t('Guardar')}</button>
          </form>
        )}
        {hasPass !== false && <button className="base-btn" onClick={() => pick('mail')} aria-expanded={open === 'mail'}>{t('Cambiar el correo')}</button>}
        {open === 'mail' && (
          <form className="acct-form" onSubmit={(e) => { e.preventDefault(); saveMail() }}>
            <label>{t('Contraseña')}<input type="password" value={a} onChange={(e) => setA(e.target.value)} autoComplete="current-password" /></label>
            <label>{t('Correo nuevo')}<input type="email" value={b} onChange={(e) => setB(e.target.value)} autoComplete="email" /></label>
            <button className="base-btn" disabled={busy || !a}>{t('Cambiar')}</button>
          </form>
        )}
        {(open === 'pass' || open === 'mail') && msg && <p className={'acct-note ' + (bad ? 'bad' : 'good')} role={bad ? 'alert' : 'status'}>{t(msg)}</p>}
      </Section>
      <Section title={t('Mis datos')}>
        <p className="acct-note">{t('Todo lo que guardamos de tu cuenta, en un archivo: cuenta, objetos, mundos y archivos (no las contraseñas).')}</p>
        <a className="base-btn" href="/api/cuentas/exportar" download>{t('⬇ Descargar mis datos')}</a>
        <button className="base-btn danger" onClick={() => pick('del')} aria-expanded={open === 'del'}>{t('Eliminar mi cuenta')}</button>
        {open === 'del' && (
          <form className="acct-form" onSubmit={(e) => { e.preventDefault(); del() }}>
            <p className="acct-note bad">{t('Se borran tu cuenta, tus objetos, mundos y archivos, para siempre. No se puede deshacer.')}</p>
            <label>{hasPass ? t('Tu contraseña') : `Escribe tu nombre (${session.name})`}<input type={hasPass ? 'password' : 'text'} value={a} onChange={(e) => setA(e.target.value)} autoComplete="off" /></label>
            <button className="base-btn danger" disabled={busy || !a}>{t('Eliminar para siempre')}</button>
            {msg && <p className={'acct-note ' + (bad ? 'bad' : 'good')} role={bad ? 'alert' : 'status'}>{t(msg)}</p>}
          </form>
        )}
      </Section>
    </>
  )
}

/** Pestaña «Ajustes» (rueda de la barra izquierda, al final): «Cuenta» (quién ha entrado: usuario, correo y su estado) y «Acerca de» (qué es, versión y commit).
 *  Spec: docs/izquierda/ajustes/ajustes.md. En modo administrador no hay cuenta. */
export default function SettingsTab({ session, onExit }) {
  const { lang, setLang } = useLang()
  const player = session?.mode === 'player'
  const [srv, setSrv] = useState(undefined)   // undefined = consultando · null = sin servidor · { version, … }
  const [hasPass, setHasPass] = useState(undefined)   // si la cuenta tiene contraseña (las de Google puro, no)
  useEffect(() => { serverInfo().then(setSrv) }, [])
  useEffect(() => { if (player) whoami().then((u) => setHasPass(u ? u.clave : undefined)) }, [player])
  return (
    <>
    <Section title={t('Cuenta')}>
      {player ? (
        <dl className="acct">
          <dt>{t('Usuario')}</dt><dd>{session.name}</dd>
          <dt>{t('Correo')}</dt>
          <dd>{session.email
            ? <>{session.email} <span className={'acct-tag ' + (session.verified ? 'ok' : 'warn')}>{session.verified ? 'confirmado' : t('sin confirmar')}</span></>
            : <span className="acct-tag warn">{t('sin correo')}</span>}</dd>
          <dt>{t('Código')}</dt><dd>{session.code}</dd>
        </dl>
      ) : (
        <p className="acct-note">{t('Modo administrador: el taller sin cuenta. No hay usuario ni correo.')}</p>
      )}
      {player && !session.verified && <p className="acct-note">{session.email ? t('Confirma el correo con el enlace que te enviamos (aviso de arriba).') : t('Añade un correo desde el aviso de arriba para poder recuperar tu contraseña.')}</p>}
      {onExit && <button className="base-btn" onClick={onExit}>{t('⏻ Salir')}</button>}
    </Section>
    {player && session.verified && <Security session={session} onExit={onExit} hasPass={hasPass} />}
    <Section title={t('Idioma')}>
      <div className="chips">
        {LANGS.map(([code, , name]) => (
          <button key={code} className={'chip' + (lang === code ? ' on' : '')} lang={code} onClick={() => setLang(code)}>{t(name)}</button>
        ))}
      </div>
      <p className="acct-note">{t('Se aplica al momento y se recuerda en este navegador. Las traducciones al inglés y al francés son borradores: lo que falte se ve en español.')}</p>
    </Section>
    <Section title={t('Acerca de')}>
      <p className="acct-note">{t('Avatar 3D: un avatar 3D paramétrico (cara y cuerpo) con emociones, posturas y secuencias, para construir mundos y escenas con varios avatares y grabar historias en vídeo.')}</p>
      <dl className="acct">
        <dt>{t('Versión')}</dt><dd>{t(BUILD.version)}</dd>
        <dt>{t('Commit')}</dt><dd><code>{buildLabel()}</code>{BUILD.dirty && <span className="acct-tag warn" title={t('Había cambios sin commitear al compilar: el commit no describe el código exacto')}>{t('con cambios')}</span>}</dd>
        <dt>{t('Compilada')}</dt><dd>{t(BUILD.date) || '—'}</dd>
        <dt>{t('Servidor')}</dt><dd>{srv === undefined ? 'consultando…' : srv ? <code>{srv.version ?? 'versión anterior (sin dato)'}</code> : t('sin servidor (archivo local)')}</dd>
      </dl>
      <p className="acct-note"><a href={legalUrl('condiciones', lang)} target="_blank" rel="noopener">{t('Condiciones de uso')}</a> · <a href={legalUrl('privacidad', lang)} target="_blank" rel="noopener">{t('Política de privacidad')}</a></p>
    </Section>
    </>
  )
}
