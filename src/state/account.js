// Cuentas de jugador (spec: docs/transversal/cuentas_y_datos.md). Contrato (servidor: backend/servidor.py):
//   POST /api/cuentas/registro  { nombre, correo, clave } → 201 { codigo, nombre, correo, verificado }
//        409 «nombre» | «correo» ya en uso   422 «nombre» | «correo» | «clave» no válidos   429 demasiados registros
//   POST /api/cuentas/entrar    { nombre, clave } → 200 { codigo, nombre, correo, verificado }   (`nombre` puede ser el nombre o el correo)
//        401 credenciales   429 demasiados intentos
//   POST /api/cuentas/verificar { token } → 200 { ok, nombre } | 400 enlace no válido o caducado   (el token viene en el enlace del correo)
//   POST /api/cuentas/reenviar  → 200 (vuelve a enviar el enlace)       POST /api/cuentas/correo { correo } → 200 (cuentas antiguas sin correo)
//   POST /api/cuentas/salir     → 200 (borra la sesión)     GET /api/cuentas/yo → 200 { codigo, nombre, correo, verificado } | 401 sin sesión
// La sesión viaja en una cookie HttpOnly que pone el servidor: el código de la página nunca ve la contraseña guardada ni el token.

export const NAME_RE = /^[A-Za-z0-9_-]{3,24}$/
export const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]{1,189}\.[^@\s.]{2,24}$/
export const MIN_PASS = 10   // al registrarse; al entrar se aceptan las contraseñas antiguas (de 8)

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
  let detail = ''
  try { detail = (await r.json()).detail } catch { /* sin cuerpo */ }
  if (r.status === 422) return { error: { nombre: 'name', correo: 'email', clave: 'pass', nueva: 'pass', condiciones: 'terms' }[detail] ?? 'name' }
  if (r.status === 409) return { error: { nombre: 'taken', correo: 'takenMail' }[detail] ?? 'server' }
  return { error: { 400: 'badLink', 401: 'creds', 403: 'suspended', 429: 'wait', 503: 'nogoogle' }[r.status] ?? 'server' }
}

/** → { ok: { codigo, nombre, correo, verificado } } o { error: 'creds' | 'taken' | 'takenMail' | 'name' | 'email' | 'pass' | 'wait' | 'net' | 'server' } */
export const register = (nombre, correo, clave) => post('/api/cuentas/registro', { nombre, correo, clave, acepto: true })   // el formulario ya exige la casilla de las condiciones
export const login = (nombre, clave) => post('/api/cuentas/entrar', { nombre, clave })
/** Confirma el correo con el token del enlace → { ok: { ok, nombre } } o { error: 'badLink' | … }. */
export const verifyEmail = (token) => post('/api/cuentas/verificar', { token })
export const resendVerification = () => post('/api/cuentas/reenviar', {})
/** Para las cuentas anteriores al correo: añade el correo a la cuenta de la sesión y envía el enlace. */
export const addEmail = (correo) => post('/api/cuentas/correo', { correo })

/** Recuperar la contraseña (C2): el servidor responde siempre igual, exista o no el correo. */
export const forgotPassword = (correo) => post('/api/cuentas/olvide', { correo })
export const resetPassword = (token, clave) => post('/api/cuentas/restablecer', { token, clave })
/** Entrar con Google (C3): con `credential` solo → { ok: { falta: 'nombre', correo } } si es nueva; después con `nombre` y `acepto`. */
export const googleLogin = (credential, nombre, acepto) => post('/api/cuentas/google', { credential, ...(nombre ? { nombre, acepto: !!acepto } : {}) })
/** Gestión de la cuenta (C5). */
export const changePassword = (actual, nueva) => post('/api/cuentas/cambiar-clave', { actual, nueva })
export const changeEmail = (clave, correo) => post('/api/cuentas/cambiar-correo', { clave, correo })
export const deleteAccount = (body) => post('/api/cuentas/borrar', body)   // { clave } o { nombre } (cuentas de Google)

/** La cuenta de la sesión abierta (cookie) → { codigo, nombre, correo, verificado } o null (sin sesión o sin servidor). */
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
