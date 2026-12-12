// Mercado (M1; servidor: backend/mercado.py, spec docs/transversal/mercado.md §7). Todo viene del servidor y de la sesión (cookie).
//   GET  /api/mercado?tipo=&q=&pagina=   → { items: [ficha + tengo], hay_mas }      (público)
//   GET  /api/mercado/:id                → ficha + { tengo, requiere: [{ id, nombre, tipo, veces, tengo, disponible }] }
//   POST /api/yo/obtener { modelo }      → { ya, ejemplar, impresos: [id], faltan: [id] }   409 agotado · 402 con precio · 403 correo sin confirmar
//   GET  /api/yo/coleccion?tipo=         → { items: [ficha + serie, edicion_n, origen] }    (solo lo mío)
//   GET  /api/yo/modelo/:id/datos        → el contenido (solo con un ejemplar)
//   POST /api/yo/guardar { tipo, nombre, datos } → { id, nuevo }   (guardar lo propio en la cuenta: sustituye a «guardar archivo»)   409 «limite» · 413 · 422
//   DELETE /api/yo/coleccion/:id         → borra una creación propia
// Devuelven { ok } o { error }. Quien obtiene algo avisa con `announceChange()` para que «Mi colección» se refresque.
import { N_ } from '../i18n.js'

// los tipos del catálogo, en el orden de la pestaña Mercado (además hay emociones y guiones, solo propios)
export const KINDS = [['avatar', N_('Avatares')], ['outfit', N_('Vestuario')], ['piece', N_('Piezas')], ['scene', N_('Escenas')], ['posture', N_('Posturas')], ['sequence', N_('Secuencias')], ['build-log', N_('Registros de construcción')]]

async function call(method, path, body) {
  let r
  try {
    r = await fetch(path, { method, credentials: 'same-origin', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
  } catch { return { error: 'net' } }
  if (r.ok) { try { return { ok: await r.json() } } catch { return { error: 'server' } } }
  let detail = ''
  try { detail = (await r.json()).detail } catch { /* sin cuerpo */ }
  if (r.status === 409 && detail === 'limite') return { error: 'limit' }
  return { error: { 401: 'auth', 402: 'price', 403: 'unverified', 404: 'gone', 409: 'soldout', 413: 'big', 422: 'invalid', 429: 'rate' }[r.status] ?? 'server' }
}

const qs = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v) p.set(k, v); const s = p.toString(); return s ? '?' + s : '' }

export const listMarket = (tipo, q = '', pagina = 0) => call('GET', '/api/mercado' + qs({ tipo, q, pagina: pagina || '' }))
export const getModel = (id) => call('GET', `/api/mercado/${id}`)
export const obtain = (modelo) => call('POST', '/api/yo/obtener', { modelo })
export const myCollection = (tipo) => call('GET', '/api/yo/coleccion' + qs({ tipo }))
export const modelData = (id) => call('GET', `/api/yo/modelo/${id}/datos`)
export const deleteOwn = (id) => call('DELETE', `/api/yo/coleccion/${id}`)

/**
 * Guarda lo que el jugador ha hecho en su cuenta (no hay «guardar archivo»). El tipo sale del `type` del contenido (el avatar no lleva).
 * Con el mismo tipo y nombre sustituye lo anterior. Avisa con el evento `account-saved` (lo muestra `ui/SaveToast.jsx`) y refresca «Mi colección».
 */
export async function saveToAccount(data, name) {
  const tipo = data?.type ?? 'avatar'
  const nombre = String(name || data?.name || '').trim().slice(0, 60) || tipo
  const r = await call('POST', '/api/yo/guardar', { tipo, nombre, datos: data })
  window.dispatchEvent(new CustomEvent('account-saved', { detail: { name: nombre, ok: !!r.ok, error: r.error } }))
  if (r.ok) announceChange()
  return r
}

/** El contenido de un modelo que tengo, entregado como si se hubiera elegido en un <input type="file"> (lo que esperan `readJsonFile` y compañía). */
export async function modelAsEvent(id, name) {
  const r = await modelData(id)
  if (!r.ok) throw new Error(r.error)
  const file = new File([JSON.stringify(r.ok)], (name || id) + '.json', { type: 'application/json' })
  return { target: { files: [file], value: '' } }
}

const CHANGED = 'market-changed'
export const announceChange = () => window.dispatchEvent(new Event(CHANGED))
export const onChange = (fn) => { window.addEventListener(CHANGED, fn); return () => window.removeEventListener(CHANGED, fn) }

export const MARKET_ERRORS = {
  net: N_('Sin conexión con el servidor.'), auth: N_('Entra con tu cuenta para obtener o guardar.'), unverified: N_('Confirma tu correo para obtener o guardar.'),
  price: N_('Este modelo tiene precio y aún no se puede comprar.'), gone: N_('Ese modelo ya no está disponible.'), soldout: N_('Se agotó la tirada de este modelo.'),
  rate: N_('Demasiadas peticiones: espera un momento.'), big: N_('Es demasiado grande para guardarlo (máximo 4 MB).'), invalid: N_('El contenido no es válido.'),
  limit: N_('Tienes 300 creaciones guardadas: borra alguna de «Mi colección» para guardar otra.'), server: N_('El servidor no pudo atender la petición.'),
}
