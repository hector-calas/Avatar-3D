// ─────────────────────────────────────────────────────────────────────────────
// Guion: una lista de eventos con tiempo que dirige la aplicación (spec: docs/derecha/produccion/guion.md).
//   { bpm: 120, loop: false, end?: ms, cues: [ { b: 4, do: 'avatar.random', mode: 3 }, … ] }
// El tiempo de un evento es `b` (compás, en pulsos: 0 = el inicio, 1 = un pulso después…) o `t` (ms).
// Con `bpm` = 120 un pulso dura 500 ms. Todos los eventos son datos JSON: el mismo guion lo puede
// escribir una persona, un generador o, más adelante, una IA.
// ─────────────────────────────────────────────────────────────────────────────

export const MAX_CUES = 4000
export const BPM_MIN = 30
export const BPM_MAX = 300

/**
 * Acciones disponibles: id → descripción y argumentos. `target` (avatar al que afecta) es un número
 * (posición en el reparto, 0 = el primero), 'all' (todos) o 'others' (todos menos el primero); por
 * defecto, 0.
 */
export const ACTIONS = {
  'avatar.random':   { help: 'Aspecto aleatorio del avatar. mode: 1 típico, 2 variado, 3 libre (por defecto 3). Con body: true cambian también las proporciones del cuerpo; con emotion: false no cambia la cara.' },
  'avatar.outfit':   { help: 'Cambia la ropa. preset: nombre de un conjunto (Karategi, Deporte, Casual, Desnudo) o random: true para uno al azar con colores.' },
  'avatar.set':      { help: 'Cambia valores del avatar: patch: { clave: valor, … } (las mismas claves que su archivo).' },
  'avatar.face':     { help: 'Pone una emoción. emotion: id (happy, sad, angry…), intensity: 0–1,4.' },
  'avatar.play':     { help: 'Empieza la secuencia del avatar (la que tenga cargada).' },
  'avatar.speak':    { help: 'El avatar mueve la boca como si hablara o cantara (on: true, por defecto) o la cierra (on: false). No hay sonido: es solo el movimiento de la boca.' },
  'avatar.die':      { help: 'El avatar muere: deja de dibujarse y de actuar, pero sigue en el reparto (se ve «☠» en la pestaña Avatares). Es lo mismo que le pasa si cae por debajo de −100.' },
  'avatar.revive':   { help: 'Revive al avatar caído: vuelve a dibujarse donde murió (el último sitio con suelo, si cayó).' },
  'avatar.walk':     { help: 'Camina hasta un punto (x, y del escenario) y se para al llegar. gait: walk, jog, run o sneak (por defecto walk); speed: velocidad (por defecto 1). Con points: [{x, y}, …] recorre una ruta; loop: true la repite.' },
  'avatar.gesture':  { help: 'Un gesto o cambio de posición. gesture: wave (saludar), bow, nod, shake, point, crouch, sit o rise (levantarse).' },
  'avatar.turn':     { help: 'Se gira en el sitio hasta mirar a un punto: x, y (del escenario) o toward: el número de otro avatar del reparto.' },
  'avatar.stop':     { help: 'Para la secuencia del avatar.' },
  'world.set':       { help: 'Cambia el escenario con nombres de puntos de partida: floor, sky, room, light ("auto" = la que propone el cielo o la sala), gradient: { colorA, colorB, scale… } (fondo degradado), backdrop (id).' },
  'objects.set':     { help: 'Sustituye los objetos por list: [ { type, x, y, yaw, scale, color… } ].' },
  'objects.ring':    { help: 'Objetos en anillo alrededor del centro: types: [ids], n, radius, scale, seed. Sustituye a los que hubiera.' },
  'objects.clear':   { help: 'Quita todos los objetos.' },
  'cast.ring':       { help: 'Deja n avatares más alrededor del primero, en anillo (radius), con aspecto aleatorio (mode) y su secuencia en marcha. Sustituye a los que hubiera.' },
  'cast.clear':      { help: 'Deja solo el primer avatar.' },
  'camera.orbit':    { help: 'La cámara gira alrededor de center: [x, y, z]. radius, height (de la cámara sobre el suelo), speed (grados por segundo, negativo = al revés), fov, phase (grados de partida). Con arc (grados) no da la vuelta: oscila ±arc delante del avatar (phase = el centro del vaivén). Cambiar los valores es suave. off: true la suelta.' },
  'camera.shot':     { help: 'Va a un encuadre guardado: shot (id o número), move (ms).' },
  'camera.punch':    { help: 'Un golpe de zoom al ritmo: fov (grados, negativo = acerca), ms.' },
}

const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** Un evento con el tiempo ya en milisegundos (`ms`), o null si no es válido. */
export function sanitizeCue(c, bpm) {
  if (!c || typeof c !== 'object' || !(c.do in ACTIONS)) return null
  const ms = typeof c.t === 'number' && Number.isFinite(c.t) ? c.t : num(c.b, NaN) * (60000 / bpm)
  if (!Number.isFinite(ms) || ms < 0 || ms > 3600000) return null
  const { b, t, ...args } = c
  return { ...args, ...(typeof b === 'number' && Number.isFinite(b) ? { b } : {}), ...(typeof t === 'number' && Number.isFinite(t) ? { t } : {}), ms: Math.round(ms) }
}

/** Valida un guion cargado de un archivo (los eventos no válidos se descartan) y los ordena por tiempo. */
export function sanitizeScript(s) {
  const out = { bpm: 120, loop: false, end: 0, cues: [] }
  if (!s || typeof s !== 'object') return out
  out.bpm = clamp(num(s.bpm, 120), BPM_MIN, BPM_MAX)
  out.loop = s.loop === true
  out.end = clamp(Math.round(num(s.end, 0)), 0, 3600000)
  if (Array.isArray(s.cues)) {
    s.cues.slice(0, MAX_CUES).forEach((c) => { const q = sanitizeCue(c, out.bpm); if (q) out.cues.push(q) })
    out.cues.sort((a, b) => a.ms - b.ms)   // estable: a igual tiempo, el orden del archivo
  }
  return out
}

/** Guion → objeto de archivo (quita el `ms` calculado: lo que se guarda es lo que se escribió). */
export function serializeScript(s) {
  return { v: 1, type: 'script', bpm: s.bpm, loop: s.loop, ...(s.end ? { end: s.end } : {}), cues: s.cues.map(({ ms, ...c }) => c) }
}

/** Duración del guion en ms: `end` si lo trae, o el último evento más un pulso. */
export function scriptDuration(s) {
  if (!s.cues.length) return 0
  return s.end || s.cues[s.cues.length - 1].ms + Math.round(60000 / s.bpm)
}

export const emptyScript = () => ({ bpm: 120, loop: false, end: 0, cues: [] })

/** Resumen de un evento en una línea, para la lista de la interfaz. */
export function describeCue(c) {
  const { ms, b, t, do: action, ...args } = c
  const rest = Object.entries(args).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v).slice(0, 40) : v}`).join(', ')
  return `${(ms / 1000).toFixed(2)} s · ${action}${rest ? ' · ' + rest : ''}`
}
