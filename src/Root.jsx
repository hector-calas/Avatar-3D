import { useEffect, useState } from 'react'
import App from './App.jsx'
import Home from './home/Home.jsx'
import ConfirmGate from './home/ConfirmGate.jsx'
import { whoami, logout, verifyEmail } from './state/account.js'
import { useLang } from './i18n.js'

// Punto de entrada: sin sesión se ve la página de inicio; con sesión, la aplicación. La sesión de un jugador la guarda el
// servidor en una cookie HttpOnly (backend/servidor.py, fase A0): al abrir se pregunta quién es (`whoami`). El modo
// administrador no tiene cuenta: solo se recuerda, mientras dure la pestaña, para no volver al inicio al recargar.
const KEY = 'avatar3d.session'

// Enlace de confirmación del correo (`/?verificar=<token>`): se gasta una sola vez por carga (el modo estricto de React ejecutaría el efecto dos veces)
const VERIFY_TOKEN = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('verificar') : null
// Enlace de recuperar la contraseña (`/?restablecer=<token>`): lo gasta el formulario de la página de inicio, no esta pantalla
const RESET_TOKEN = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('restablecer') : null
if (RESET_TOKEN) { try { history.replaceState(null, '', location.pathname + location.hash) } catch { /* sin historial */ } }
let verifyPromise = null
function verifyOnce() {
  if (!VERIFY_TOKEN) return Promise.resolve(null)
  if (!verifyPromise) {
    try { history.replaceState(null, '', location.pathname + location.hash) } catch { /* sin historial */ }
    verifyPromise = verifyEmail(VERIFY_TOKEN)
  }
  return verifyPromise
}

function remembered() {
  try { return sessionStorage.getItem(KEY) === 'admin' ? { mode: 'admin' } : null } catch { return null }
}

export default function Root() {
  useLang()   // al cambiar de idioma se vuelve a dibujar toda la aplicación (t() lee el idioma actual)
  const [session, setSession] = useState(remembered)
  const [checking, setChecking] = useState(() => !remembered() && location.protocol !== 'file:')
  const [notice, setNotice] = useState(null)   // { kind: 'verified' | 'badLink' } tras abrir el enlace del correo
  useEffect(() => {
    if (!checking) return
    let live = true
    ;(async () => {
      const v = await verifyOnce()                 // primero se confirma el correo y después se pregunta quién es: la sesión ya lo verá confirmado
      if (!live) return
      if (v) setNotice({ kind: v.ok ? 'verified' : 'badLink' })
      const u = await whoami()
      if (!live) return
      if (u && !RESET_TOKEN) setSession({ mode: 'player', code: u.codigo, name: u.nombre, email: u.correo, verified: u.verificado, hasPass: u.clave })
      setChecking(false)
    })()
    return () => { live = false }
  }, [checking])
  if (checking) return <div className="boot" role="status" aria-label="…" />
  if (!session) {
    return <Home resetToken={RESET_TOKEN} notice={notice} onDismissNotice={() => setNotice(null)} onEnter={(s) => {
      try { if (s.mode === 'admin') sessionStorage.setItem(KEY, 'admin') } catch { /* sin almacenamiento */ }
      setSession(s)
    }} />
  }
  const exit = async () => {
    try { sessionStorage.removeItem(KEY) } catch { /* sin almacenamiento */ }
    if (session.mode === 'player') await logout()
    setSession(null)
  }
  // un jugador con cuenta no entra hasta confirmar el correo (el modo administrador no tiene cuenta ni correo)
  if (session.mode === 'player' && !session.verified) {
    return <ConfirmGate session={session} onExit={exit} onSession={(s, confirmed) => { if (confirmed) setNotice({ kind: 'verified' }); setSession(s) }} />
  }
  return <App session={session} onExit={exit} notice={notice} onDismissNotice={() => setNotice(null)} />
}
