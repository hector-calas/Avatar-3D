// Cuentas de jugador (spec: docs/transversal/creaciones_y_misiones.md y docs/transversal/inventario.md).
// Hasta que el servidor tenga las cuentas (fase A0) estas llamadas devuelven el error 'server'. El contrato previsto:
//   POST /api/cuentas/registro  { nombre, clave } → 201 { codigo, nombre }   409 nombre repetido   422 datos no válidos
//   POST /api/cuentas/entrar    { nombre, clave } → 200 { codigo, nombre }   401 credenciales      429 demasiados intentos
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
