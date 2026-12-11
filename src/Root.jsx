import { useState } from 'react'
import App from './App.jsx'
import Home from './home/Home.jsx'

// Punto de entrada: sin sesión se ve la página de inicio; con sesión, la aplicación. La sesión de verdad de un jugador la
// guarda el servidor en una cookie (fase A0 de docs/transversal/pagina_de_inicio.md); aquí solo se recuerda, mientras dure la
// pestaña, que se entró en modo administrador, para no volver al inicio cada vez que se recarga mientras se diseña.
const KEY = 'avatar3d.session'

function remembered() {
  try { return sessionStorage.getItem(KEY) === 'admin' ? { mode: 'admin' } : null } catch { return null }
}

export default function Root() {
  const [session, setSession] = useState(remembered)
  if (!session) {
    return <Home onEnter={(s) => {
      try { if (s.mode === 'admin') sessionStorage.setItem(KEY, 'admin') } catch { /* sin almacenamiento */ }
      setSession(s)
    }} />
  }
  return <App />
}
