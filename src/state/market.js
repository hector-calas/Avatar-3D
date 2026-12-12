// Mercado (M1; servidor: backend/mercado.py, spec docs/transversal/mercado.md §7). Todo viene del servidor y de la sesión (cookie).
//   GET  /api/mercado?tipo=&q=&pagina=   → { items: [ficha + tengo], hay_mas }      (público)
//   GET  /api/mercado/:id                → ficha + { tengo, requiere: [{ id, nombre, tipo, veces, tengo, disponible }] }
//   POST /api/yo/obtener { modelo }      → { ya, ejemplar, impresos: [id], faltan: [id] }   409 agotado · 402 con precio · 403 correo sin confirmar
//   GET  /api/yo/coleccion?tipo=         → { items: [ficha + serie, edicion_n, origen] }    (solo lo mío)
//   GET  /api/yo/modelo/:id/datos        → el contenido (solo con un ejemplar)
// Devuelven { ok } o { error }. Quien obtiene algo avisa con `announceChange()` para que «Mi colección» se refresque.
import { N_ } from '../i18n.js'

export const KINDS = [['avatar', N_('Avatares')], ['outfit', N_('Vestuario')], ['piece', N_('Piezas')], ['scene', N_('Escenas')]]

async function call(method, path, body) {
  let r
  try {
    r = await fetch(path, { method, credentials: 'same-origin', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
  } catch { return { error: 'net' } }
  if (r.ok) { try { return { ok: await r.json() } } catch { return { error: 'server' } } }
  return { error: { 401: 'auth', 402: 'price', 403: 'unverified', 404: 'gone', 409: 'soldout', 429: 'rate' }[r.status] ?? 'server' }
}

const qs = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v) p.set(k, v); const s = p.toString(); return s ? '?' + s : '' }

export const listMarket = (tipo, q = '', pagina = 0) => call('GET', '/api/mercado' + qs({ tipo, q, pagina: pagina || '' }))
export const getModel = (id) => call('GET', `/api/mercado/${id}`)
export const obtain = (modelo) => call('POST', '/api/yo/obtener', { modelo })
export const myCollection = (tipo) => call('GET', '/api/yo/coleccion' + qs({ tipo }))
export const modelData = (id) => call('GET', `/api/yo/modelo/${id}/datos`)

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
  net: N_('Sin conexión con el servidor.'), auth: N_('Entra con tu cuenta para obtener modelos.'), unverified: N_('Confirma tu correo para obtener modelos.'),
  price: N_('Este modelo tiene precio y aún no se puede comprar.'), gone: N_('Ese modelo ya no está disponible.'), soldout: N_('Se agotó la tirada de este modelo.'),
  rate: N_('Demasiadas peticiones: espera un momento.'), server: N_('El servidor no pudo atender la petición.'),
}
