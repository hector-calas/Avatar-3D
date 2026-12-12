// Mundos guardados en la cuenta (C4; servidor: backend/mundos.py, spec docs/transversal/cuentas_y_datos.md §4).
//   GET /api/yo/mundos → { mundos: [{ id, nombre, version, bytes, miniatura, creado, actualizado }] }
//   GET /api/yo/mundos/:id → ficha + { datos }      POST { nombre, datos } → 201 ficha      PUT { datos?, nombre?, version } → 200 ficha | 409 { conflicto, actual }
//   DELETE /api/yo/mundos/:id      422 «nombre» | «datos»…   409 «nombre» (repetido) | «limite» (20 por cuenta)   413 demasiado grande   403 correo sin confirmar
// `datos` es el archivo de escena de siempre (serializeScene). Devuelven { ok } o { error }.

async function call(method, path, body) {
  let r
  try {
    r = await fetch(path, { method, credentials: 'same-origin', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
  } catch { return { error: 'net' } }
  if (r.ok) { try { return { ok: await r.json() } } catch { return { error: 'server' } } }
  let detail = ''
  try { detail = (await r.json()).detail } catch { /* sin cuerpo */ }
  if (r.status === 409 && detail && typeof detail === 'object') return { error: 'conflict', actual: detail.actual }
  if (r.status === 409) return { error: detail === 'limite' ? 'limit' : 'taken' }
  return { error: { 401: 'auth', 403: 'unverified', 404: 'gone', 413: 'big', 422: 'invalid' }[r.status] ?? 'server' }
}

export const listWorlds = () => call('GET', '/api/yo/mundos')
export const getWorld = (id) => call('GET', `/api/yo/mundos/${id}`)
export const saveNewWorld = (nombre, datos) => call('POST', '/api/yo/mundos', { nombre, datos })
export const updateWorld = (id, datos, version) => call('PUT', `/api/yo/mundos/${id}`, { datos, version })
export const deleteWorld = (id) => call('DELETE', `/api/yo/mundos/${id}`)

export const WORLD_ERRORS = {
  net: 'Sin conexión con el servidor.', auth: 'Entra con tu cuenta para guardar mundos.', unverified: 'Confirma tu correo para guardar mundos.',
  gone: 'Ese mundo ya no existe.', big: 'El mundo es demasiado grande (máximo 4 MB).', invalid: 'Nombre o escena no válidos.',
  taken: 'Ya tienes un mundo con ese nombre.', limit: 'Tienes 20 mundos: borra alguno para guardar otro.',
  conflict: 'Ese mundo cambió en otro sitio: ábrelo de nuevo antes de guardar.', server: 'El servidor no pudo atender la petición.',
}
