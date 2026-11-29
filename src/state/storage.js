// Utilidades de localStorage (no fallan si el almacenamiento no está disponible).
export const readJson = (key, fallback = {}) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback } catch { return fallback }
}
export const writeJson = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* noop */ }
}

/** Descarga un objeto como archivo .json. */
export function downloadJson(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name.replace(/[^a-z0-9áéíóúñ._-]/gi, '_')
  a.click()
  URL.revokeObjectURL(url)
}

/** Lee un archivo elegido en un <input type="file"> y entrega el JSON parseado (o lanza error). */
export function readJsonFile(event, onData, onError) {
  const f = event.target.files?.[0]
  if (!f) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    try { onData(JSON.parse(ev.target.result)) } catch (err) { onError?.(err) }
  }
  reader.readAsText(f)
  event.target.value = ''
}

/**
 * Lee todos los archivos elegidos en un <input type="file" multiple>, en el orden elegido.
 * Entrega [{ file, data }] con los que se pudieron leer y [nombres] de los que no.
 */
export async function readJsonFiles(event, onDone) {
  const files = [...(event.target.files ?? [])]
  event.target.value = ''
  const ok = []
  const failed = []
  for (const file of files) {
    try { ok.push({ file, data: JSON.parse(await file.text()) }) } catch { failed.push(file.name) }
  }
  onDone(ok, failed)
}
