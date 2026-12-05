import { SHAPES, getShapeW } from '../headShapes.js'
import { HAIRS } from '../hair.js'
import { NOSES, EARS, BROWS, EYES, MOUTHS } from '../parts.js'
import { EMOTIONS } from '../emotions.js'

// Aleatorización del aspecto de un avatar. Devuelve un parche del estado (ver avatarState.js)
// y la emoción elegida; quien llama los aplica.

// ── Utilidades de aleatoriedad ───────────────────────────────────────────────
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const rnd  = (min, max) => min + Math.random() * (max - min)
const rndW = () => Math.min(1.4, Math.max(0.08, rnd(0.1, 1.35)))

/** Valor gaussiano centrado en mean con desviación std, acotado a [min, max]. */
function gauss(mean, std, min = -Infinity, max = Infinity) {
  const u1 = Math.random() || 1e-10
  const z  = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * Math.random())
  return Math.min(max, Math.max(min, mean + z * std))
}

/** Pick ponderado sobre un objeto {clave: peso}. */
function wPick(weights) {
  const entries = Object.entries(weights)
  const total   = entries.reduce((s, [, w]) => s + w, 0)
  let r = Math.random() * total
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k }
  return entries[entries.length - 1][0]
}

/** Pick ponderado sobre [{v, w}]. */
function wPickArr(arr) {
  const total = arr.reduce((s, o) => s + o.w, 0)
  let r = Math.random() * total
  for (const o of arr) { r -= o.w; if (r <= 0) return o.v }
  return arr[arr.length - 1].v
}

// ── Pesos para modos Típico y Variado ───────────────────────────────────────
// En modo Típico los pesos de 'none' se anulan antes de llamar a wPick.
const W = {
  shape: { sphere:3, box:2, pyramid:2, oval:4, pear:3, diamond:2, heart:3, square:2, cylinder:1, alien:0.3 },
  hair:  { none:1, short:4, bangs:3, long:4, mohawk:1, afro:2, pony:3 },
  eyes:  { normal:4, big:3, small:3, almond:3, droopy:2, cat:2, goat:1, anime:2, bead:0.5 },
  brows: { none:1, natural:4, thick:3, thin:3, arched:3, straight:2, angular:2, bushy:2, unibrow:1 },
  mouth: { none:1, normal:4, thin:3, full:3, wide:2, small:3, smirk:2, grin:2, pout:2, line:1, robot:1 },
  nose:  { none:1, normal:4, small:3, aquiline:2, wide:2, long:2, pyramid:0.3, pyramidUp:0.3, pyramidFlat:0.3 },
  ears:  { none:1, normal:4, small:3, big:2, flared:2, elf:1 },
  emo:   { neutral:3, happy:3, sad:2, angry:2, surprised:2, fear:1, disgust:1, contempt:1, thinking:3, embarrassed:2 },
}
const noNone = (w) => Object.fromEntries(Object.entries(w).filter(([k]) => k !== 'none'))

// Paletas ponderadas para colores naturales (modos 1 y 2)
const SKIN_W  = [{v:'#fde8d8',w:2},{v:'#f5c9a0',w:3},{v:'#e8b494',w:4},{v:'#d4956a',w:3},{v:'#c07843',w:3},{v:'#8b5e3c',w:2},{v:'#6b3f28',w:2},{v:'#3d2010',w:1},{v:'#c5d4e8',w:0.3},{v:'#d4b896',w:2}]
const HAIR_CW = [{v:'#1a1008',w:3},{v:'#2b1d17',w:4},{v:'#5c3a1e',w:3},{v:'#7a4a1e',w:3},{v:'#c49a6c',w:2},{v:'#f0d080',w:2},{v:'#d4506a',w:0.5},{v:'#6060c0',w:0.5},{v:'#e0e0e0',w:1},{v:'#808080',w:2},{v:'#40c0a0',w:0.3}]
const EYE_CW  = [{v:'#607d54',w:3},{v:'#3a7abf',w:3},{v:'#8b4513',w:3},{v:'#1e8080',w:2},{v:'#00b4d8',w:1},{v:'#7b5ea7',w:1},{v:'#c06040',w:1},{v:'#405080',w:2},{v:'#20a060',w:2}]
const LIP_CW  = [{v:'#c46269',w:3},{v:'#d4607a',w:2},{v:'#a04050',w:2},{v:'#8899aa',w:2},{v:'#7a2d2d',w:2},{v:'#c0906a',w:3},{v:'#e08080',w:2},{v:'#905060',w:2}]

// Paletas planas para modo Libre
const SKIN_TONES  = ['#fde8d8','#f5c9a0','#e8b494','#d4956a','#c07843','#8b5e3c','#6b3f28','#3d2010','#c5d4e8','#d4b896']
const HAIR_COLORS = ['#1a1008','#2b1d17','#5c3a1e','#7a4a1e','#c49a6c','#f0d080','#d4506a','#6060c0','#e0e0e0','#808080','#40c0a0']
const EYE_COLORS  = ['#607d54','#3a7abf','#8b4513','#00b4d8','#7b5ea7','#c06040','#1e8080','#20a060','#b06030']
const LIP_COLORS  = ['#c46269','#d4607a','#a04050','#8899aa','#7a2d2d','#c0906a','#e08080','#905060']

/**
 * mode 1 «Típico»: distribución normal, sin elementos faltantes.
 * mode 2 «Variado»: distribución normal, pueden faltar elementos.
 * mode 3 «Libre»: completamente aleatorio.
 * Devuelve { patch, emotionId, intensity }.
 */
export function randomAvatar(mode = 3) {
  if (mode === 1 || mode === 2) {
    const pw = mode === 1 ? (w) => wPick(noNone(w)) : (w) => wPick(w)
    const shapeId = wPick(W.shape)
    const baseW = getShapeW(shapeId)
    const patch = {
      shape: shapeId,
      rounding: gauss(SHAPES[shapeId].defaultRounding ?? 0.35, 0.15, 0, 1),
      wAdj: [
        gauss(baseW[0], 0.12, 0.08, 1.4),
        gauss(baseW[1], 0.12, 0.08, 1.4),
        gauss(baseW[2], 0.12, 0.08, 1.4),
        gauss(baseW[3], 0.12, 0.08, 1.4),
        baseW[4],
      ],
      skin: wPickArr(SKIN_W),
      hair: pw(W.hair),
      eyes: pw(W.eyes),
      eyeColor: wPickArr(EYE_CW),
      brows: pw(W.brows),
      mouth: pw(W.mouth),
      nose: pw(W.nose),
      ears: pw(W.ears),
    }
    if (patch.hair !== 'none') patch.hairColor = wPickArr(HAIR_CW)
    if (patch.mouth !== 'none') patch.lipColor = wPickArr(LIP_CW)
    return { patch, emotionId: wPick(W.emo), intensity: gauss(1.0, 0.2, 0.3, 1.4) }
  }

  const shapeId = pick(Object.keys(SHAPES))
  const baseW = getShapeW(shapeId)
  const patch = {
    shape: shapeId,
    rounding: Math.random(),
    wAdj: [rndW(), rndW(), rndW(), rndW(), baseW[4]],
    skin: pick(SKIN_TONES),
    hair: pick(Object.keys(HAIRS)),
    eyes: pick(Object.keys(EYES)),
    eyeColor: pick(EYE_COLORS),
    brows: pick(Object.keys(BROWS)),
    mouth: pick(Object.keys(MOUTHS)),
    nose: pick(Object.keys(NOSES)),
    ears: pick(Object.keys(EARS)),
  }
  if (patch.hair !== 'none') patch.hairColor = pick(HAIR_COLORS)
  if (patch.mouth !== 'none') patch.lipColor = pick(LIP_COLORS)
  return { patch, emotionId: pick(Object.keys(EMOTIONS)), intensity: rnd(0.6, 1.2) }
}
