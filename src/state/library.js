// Biblioteca: los archivos de ejemplo (avatares, escenas, piezas, posturas, secuencias, ropa y registros) que viajan con la
// aplicación en `datos/` cuando se despliega (deploy/preparar.ps1 genera `datos/indice.json`). Si no hay índice (abierta como
// archivo local o en desarrollo) la biblioteca no se muestra y todo sigue funcionando con los botones de «Cargar».
// Índice: [{ p: 'ruta/dentro/de/datos.json', n: nombre, t: tipo }]; tipo = avatar | scene | piece | posture | sequence | outfit | build-log.

let cache = null
const base = () => new URL('datos/', document.baseURI).href

/** Entrega el índice (o [] si no existe). Se pide una sola vez. */
export function loadLibrary() {
  if (!cache && location.protocol === 'file:') cache = Promise.resolve([])   // abierta como archivo local: no hay servidor que dé el índice
  if (!cache) {
    cache = fetch(base() + 'indice.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => (Array.isArray(j) ? j : []))
      .catch(() => [])
  }
  return cache
}

/**
 * Baja el archivo `p` de la biblioteca y lo entrega como si se hubiera elegido en un <input type="file">: un evento falso
 * con el archivo, que es lo que esperan `readJsonFile` y `readJsonFiles`. Así cada «Cargar» usa su lector de siempre.
 */
export async function fetchAsEvent(p) {
  const url = base() + p.split('/').map(encodeURIComponent).join('/')
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const file = new File([await r.text()], p.split('/').pop(), { type: 'application/json' })
  return { target: { files: [file], value: '' } }
}
