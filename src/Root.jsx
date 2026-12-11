import { useEffect, useState } from 'react'
import App from './App.jsx'
import Home from './home/Home.jsx'
import { whoami, logout } from './state/account.js'

// Punto de entrada: sin sesión se ve la página de inicio; con sesión, la aplicación. La sesión de un jugador la guarda el
// servidor en una cookie HttpOnly (backend/servidor.py, fase A0): al abrir se pregunta quién es (`whoami`). El modo
// administrador no tiene cuenta: solo se recuerda, mientras dure la pestaña, para no volver al inicio al recargar.
const KEY = 'avatar3d.session'

function remembered() {
  try { return sessionStorage.getItem(KEY) === 'admin' ? { mode: 'admin' } : null } catch { return null }
}

export default function Root() {
  const [session, setSession] = useState(remembered)
  const [checking, setChecking] = useState(() => !remembered() && location.protocol !== 'file:')
  useEffect(() => {
    if (!checking) return
    let live = true
    whoami().then((u) => { if (!live) return; if (u) setSession({ mode: 'player', code: u.codigo, name: u.nombre }); setChecking(false) })
    return () => { live = false }
  }, [checking])
  if (checking) return <div className="boot" role="status" aria-label="…" />
  if (!session) {
    return <Home onEnter={(s) => {
      try { if (s.mode === 'admin') sessionStorage.setItem(KEY, 'admin') } catch { /* sin almacenamiento */ }
      setSession(s)
    }} />
  }
  const exit = async () => {
    try { sessionStorage.removeItem(KEY) } catch { /* sin almacenamiento */ }
    if (session.mode === 'player') await logout()
    setSession(null)
  }
  return <App session={session} onExit={exit} />
}
