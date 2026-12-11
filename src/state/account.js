// Cuentas de jugador (spec: docs/transversal/creaciones_y_misiones.md y docs/transversal/inventario.md).
// Contrato (servidor: backend/servidor.py, fase A0):
//   POST /api/cuentas/registro  { nombre, clave } → 201 { codigo, nombre }   409 nombre repetido   422 datos no válidos
//   POST /api/cuentas/entrar    { nombre, clave } → 200 { codigo, nombre }   401 credenciales      429 demasiados intentos
//   POST /api/cuentas/salir     → 200 (borra la sesión)        GET /api/cuentas/yo → 200 { codigo, nombre } | 401 sin sesión
// La sesión viaja en una cookie HttpOnly que pone el servidor: el código de la página nunca ve la contraseña guardada ni el token.

export const NAME_RE = /^[A-Za-z0-9_-]{3,24}$/
export const MIN_PASS = 8

/** Pregunta al servidor qué ofrece: { ok, admin } (admin = el modo administrador está abierto) o null si no responde. */
export async function serverInfo() {
  if (location.protocol === 'file:') return null
  try {
    const r = await fetch('/api/salud', { cache: 'no-store' })
    return r.ok ? await r.json() : null
  } catch { return null }
}

async function post(path, body) {
  let r
  try {
    r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) })
  } catch { return { error: 'net' } }
  if (r.ok) { try { return { ok: await r.json() } } catch { return { error: 'server' } } }
  return { error: { 401: 'creds', 409: 'taken', 422: 'name', 429: 'wait' }[r.status] ?? 'server' }
}

/** → { ok: { codigo, nombre } } o { error: 'creds' | 'taken' | 'name' | 'wait' | 'net' | 'server' } */
export const register = (nombre, clave) => post('/api/cuentas/registro', { nombre, clave })
export const login = (nombre, clave) => post('/api/cuentas/entrar', { nombre, clave })

/** La cuenta de la sesión abierta (cookie) → { codigo, nombre } o null (sin sesión o sin servidor). */
export async function whoami() {
  if (location.protocol === 'file:') return null
  try {
    const r = await fetch('/api/cuentas/yo', { cache: 'no-store', credentials: 'same-origin' })
    return r.ok ? await r.json() : null
  } catch { return null }
}

/** Cierra la sesión en el servidor (si la había). */
export async function logout() {
  try { await fetch('/api/cuentas/salir', { method: 'POST', credentials: 'same-origin' }) } catch { /* sin servidor: nada que cerrar */ }
}
