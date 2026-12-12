import { useEffect, useState } from 'react'
import Section from '../ui/Section.jsx'
import { BUILD, buildLabel } from '../buildInfo.js'
import { serverInfo } from '../state/account.js'

/** Pestaña «Ajustes» (rueda de la barra izquierda, al final): «Cuenta» (quién ha entrado: usuario, correo y su estado) y «Acerca de» (qué es, versión y commit).
 *  Spec: docs/izquierda/ajustes/ajustes.md. En modo administrador no hay cuenta. */
export default function SettingsTab({ session, onExit }) {
  const player = session?.mode === 'player'
  const [srv, setSrv] = useState(undefined)   // undefined = consultando · null = sin servidor · { version, … }
  useEffect(() => { serverInfo().then(setSrv) }, [])
  return (
    <>
    <Section title="Cuenta">
      {player ? (
        <dl className="acct">
          <dt>Usuario</dt><dd>{session.name}</dd>
          <dt>Correo</dt>
          <dd>{session.email
            ? <>{session.email} <span className={'acct-tag ' + (session.verified ? 'ok' : 'warn')}>{session.verified ? 'confirmado' : 'sin confirmar'}</span></>
            : <span className="acct-tag warn">sin correo</span>}</dd>
          <dt>Código</dt><dd>{session.code}</dd>
        </dl>
      ) : (
        <p className="acct-note">Modo administrador: el taller sin cuenta. No hay usuario ni correo.</p>
      )}
      {player && !session.verified && <p className="acct-note">{session.email ? 'Confirma el correo con el enlace que te enviamos (aviso de arriba).' : 'Añade un correo desde el aviso de arriba para poder recuperar tu contraseña.'}</p>}
      {onExit && <button className="base-btn" onClick={onExit}>⏻ Salir</button>}
    </Section>
    <Section title="Acerca de">
      <p className="acct-note">Avatar 3D: un avatar 3D paramétrico (cara y cuerpo) con emociones, posturas y secuencias, para construir mundos y escenas con varios avatares y grabar historias en vídeo.</p>
      <dl className="acct">
        <dt>Versión</dt><dd>{BUILD.version}</dd>
        <dt>Commit</dt><dd><code>{buildLabel()}</code>{BUILD.dirty && <span className="acct-tag warn" title="Había cambios sin commitear al compilar: el commit no describe el código exacto">con cambios</span>}</dd>
        <dt>Compilada</dt><dd>{BUILD.date || '—'}</dd>
        <dt>Servidor</dt><dd>{srv === undefined ? 'consultando…' : srv ? <code>{srv.version ?? 'versión anterior (sin dato)'}</code> : 'sin servidor (archivo local)'}</dd>
      </dl>
    </Section>
    </>
  )
}
