import { NOSE_PARAMS_DEFAULT } from '../parts.js'
import { useCallback, useMemo, useReducer } from 'react'
import { SHAPES, SKIN_DEFAULT, getShapeW } from '../headShapes.js'
import { HAIR_DEFAULT, HAIR_PARAMS_DEFAULT } from '../hair.js'

// ─────────────────────────────────────────────────────────────────────────────
// Estado de UN avatar como un único objeto. Es la unidad que habrá que replicar cuando
// haya varios avatares en el escenario (ver docs/transversal/coordenadas.md).
// ─────────────────────────────────────────────────────────────────────────────

/** Valores por defecto. Es una función para que cada avatar tenga su propio wAdj. */
export const makeDefaults = () => ({
  // cara
  shape: 'sphere', rounding: 0.35, wAdj: getShapeW('sphere'),
  headW: 1, headH: 1,   // proporciones de la cabeza (escala)
  eyeSpacing: 1, eyeLift: 0, mouthLift: 0, mouthW: 1,   // reparto de los rasgos
  sex: 0,   // −1 masculino · 0 neutro · +1 femenino
  skin: SKIN_DEFAULT,
  hair: 'short', hairColor: HAIR_DEFAULT,
  topWear: 'none', bottomWear: 'none', shoes: 'none', beltOn: false,   // ropa (ver clothes.js)
  garmentP: {},   // sastrería: ajustes por prenda, { [id]: { parámetro: valor } }
  clothColor: '#f2f2ee', pantsColor: '#f2f2ee', shoeColor: '#2a2a2e', beltColor: '#141414', buttonColor: '#2b2b2b',
  noseP: { ...NOSE_PARAMS_DEFAULT },   // ajustes de la nariz
  hairP: { ...HAIR_PARAMS_DEFAULT },   // peluquería: parámetros del peinado «Personalizado»
  eyes: 'normal', eyeColor: '#607d54',
  brows: 'natural',
  mouth: 'normal', lipColor: '#c46269',
  nose: 'normal', ears: 'normal',
  mustache: 'none', beard: 'none', facialHairColor: '#2b1d17',

  // cuerpo
  shoulderW: 0.75, shoulderD: 0.38, chestD: 0.42,
  waistW: 0.44, waistD: 0.26,
  hipW: 0.65, hipD: 0.38,
  torsoLen: 0.85, neckLen: 0.22, bodyType: 0.40,
  bustSize: 0, bustSag: 0, bustSep: 0.5, bustHeight: 0.5,
  pectSize: 0,
  glutSize: 0, glutRound: 0.5, glutSep: 0.5, glutHeight: 0.5,
  bellySize: 0, bellyLow: 0,
  upperArmLen: 0.90, forearmLen: 0.80, thighLen: 1.50, shinLen: 1.30,
  upperArmThick: 1, forearmThick: 1, thighThick: 1, shinThick: 1,

  // postura (ángulos en grados; el codo va de 0 a 1)
  poseArmRaiseR: 0, poseArmRaiseL: 0, poseArmFwdR: 0, poseArmFwdL: 0,
  poseElbowR: 0, poseElbowL: 0,
  poseArmTwistR: 0, poseArmTwistL: 0,
  poseLegFwdR: 0, poseLegFwdL: 0, poseLegAbdR: 0, poseLegAbdL: 0,
  poseKneeR: 0, poseKneeL: 0,
  poseLegTwistR: 0, poseLegTwistL: 0,
  poseBodyYaw: 0,
  poseTorsoBend: 0, poseTorsoLean: 0, poseTorsoTwist: 0, poseHipYaw: 0,
  poseHeadTurn: 0, poseHeadNod: 0, poseHeadTilt: 0,
  poseSpeed: 1,   // velocidad con que el cuerpo llega a la postura (1 = normal; 3 = golpe seco)

  // posición en el escenario (X, Y sobre el suelo y giro; la altura Z la calcula el anclaje)
  avatarX: 0, avatarY: 0, avatarYaw: 0,
  visible: true,   // false: el avatar sigue en el reparto pero no se dibuja
  size: 1,         // escala del avatar entero (0,1 – 4): para ponerlo a la escala de barcos, teatros…
  gravity: true,   // cae si no hay suelo bajo los pies (fuera del piso); false: el suelo no se acaba
  dead: false,     // cayó al vacío (por debajo de DEATH_Y): sigue en el reparto, sin dibujar, hasta «Revivir»

  // acciones en curso (no se guardan en el archivo del avatar)
  walking: false, walkSpeed: 1, gait: 'walk', jump: 0, turnTo: null, route: [], routeI: 0, routeLoop: false, routing: false,   // ruta: lista de puntos {x, y} (hasta MAX_ROUTE); routeI = el punto al que va; routing = sigue la ruta mientras walking
    // jump: marca de tiempo del último salto pedido (Espacio); // gait: 'walk' | 'run' (qué marcha hace mientras walking)
  waving: false, waveMode: 'continuo', waveCycles: 3,
  wavingLeft: false, waveLeftMode: 'continuo', waveLeftCycles: 3,
})

/** Versión de los archivos .json. v2: el codo va en grados (v1: 0–1, donde 1 = 90°). */
export const FILE_VERSION = 2
export const MAX_ROUTE = 10   // puntos de una ruta

const DEFAULTS = makeDefaults()
const ACTION_KEYS = new Set([
  'walking', 'walkSpeed', 'gait', 'jump', 'turnTo', 'route', 'routeI', 'routeLoop', 'routing', 'waving', 'waveMode', 'waveCycles',
  'wavingLeft', 'waveLeftMode', 'waveLeftCycles',
])
/** Claves que se guardan en el archivo del avatar. */
export const SAVED_KEYS = Object.keys(DEFAULTS).filter((k) => !ACTION_KEYS.has(k))

const POSE_KEYS = {
  arR: 'poseArmRaiseR', arL: 'poseArmRaiseL', afR: 'poseArmFwdR', afL: 'poseArmFwdL',
  eR: 'poseElbowR', eL: 'poseElbowL', lfR: 'poseLegFwdR', lfL: 'poseLegFwdL',
  abdR: 'poseLegAbdR', abdL: 'poseLegAbdL', kR: 'poseKneeR', kL: 'poseKneeL',
  twR: 'poseArmTwistR', twL: 'poseArmTwistL',   // giro del brazo sobre el eje hombro–codo (°, + = hacia fuera)
  hrR: 'poseLegTwistR', hrL: 'poseLegTwistL',   // giro de cadera: la pierna sobre su eje (°, + = hacia fuera)
  tb: 'poseTorsoBend', tl: 'poseTorsoLean', tt: 'poseTorsoTwist', hy: 'poseHipYaw',
  hh: 'poseHeadTurn', hp: 'poseHeadNod', hl: 'poseHeadTilt',
  sp: 'poseSpeed',   // cabeza (°): girar + hacia R, asentir + hacia delante, inclinar + hacia R
   // inclinación del tronco (° hacia delante)
}

/** { arR, afR, … } (formato corto de ananku, salsa y posturas) → campos del estado. Lo no indicado va a 0. */
export const poseToPatch = (p = {}) =>
  Object.fromEntries(Object.entries(POSE_KEYS).map(([short, key]) => [key, p[short] ?? (short === 'sp' ? 1 : 0)]))

/** Campos del estado → { arR, afR, … }. */
export const patchToPose = (a) =>
  Object.fromEntries(Object.entries(POSE_KEYS).map(([short, key]) => [short, a[key]]))

function reducer(state, act) {
  switch (act.type) {
    case 'set': {
      const v = typeof act.v === 'function' ? act.v(state[act.k]) : act.v
      return v === state[act.k] ? state : { ...state, [act.k]: v }
    }
    case 'patch': return { ...state, ...act.p }
    case 'reset': return makeDefaults()
    case 'replace': return { ...makeDefaults(), ...act.s }   // otro avatar completo (cambio de avatar seleccionado)
    default: return state
  }
}

/**
 * Devuelve { a, S, set, patch, reset, applyPose }:
 *  a            estado del avatar
 *  S.clave(v)   setter de una clave (acepta una función de actualización)
 *  patch(obj)   cambia varias claves a la vez
 *  reset()      vuelve a los valores por defecto
 *  load(estado) sustituye el estado entero (otro avatar)
 *  applyPose(p) aplica una postura en formato corto (lo no indicado va a 0)
 */
export function useAvatar() {
  const [a, dispatch] = useReducer(reducer, undefined, makeDefaults)
  const set = useCallback((k, v) => dispatch({ type: 'set', k, v }), [])
  const patch = useCallback((p) => dispatch({ type: 'patch', p }), [])
  const reset = useCallback(() => dispatch({ type: 'reset' }), [])
  const load = useCallback((s) => dispatch({ type: 'replace', s }), [])
  const S = useMemo(() => Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, (v) => set(k, v)])), [set])
  const applyPose = useCallback((p) => patch(poseToPatch(p)), [patch])
  return { a, S, set, patch, reset, load, applyPose }
}

// ── Archivo del avatar ───────────────────────────────────────────────────────

/** Objeto a guardar en el archivo .json del avatar (quien llama añade la emoción). */
export function serializeAvatar(a, name) {
  const data = { v: FILE_VERSION, name: name || 'avatar' }
  for (const k of SAVED_KEYS) data[k] = a[k]
  return data
}

/**
 * Convierte un archivo cargado en un parche del estado. Solo acepta claves conocidas con el
 * mismo tipo que su valor por defecto; la forma de cabeza debe existir.
 */
export function parseAvatar(obj) {
  const p = {}
  for (const k of SAVED_KEYS) {
    if (k === 'wAdj' || k === 'shape' || k === 'rounding') continue
    if (typeof obj[k] === typeof DEFAULTS[k]) p[k] = obj[k]
  }
  if (obj.v < 2) {   // archivo antiguo: el codo estaba en 0–1
    for (const k of ['poseElbowR', 'poseElbowL']) if (typeof p[k] === 'number') p[k] = Math.round(p[k] * 90)
  }
  if (typeof obj.shape === 'string' && obj.shape in SHAPES) {
    p.shape = obj.shape
    p.rounding = typeof obj.rounding === 'number' ? obj.rounding : SHAPES[obj.shape].defaultRounding ?? 0.35
    p.wAdj = Array.isArray(obj.wAdj) && obj.wAdj.length === 5 ? obj.wAdj : getShapeW(obj.shape)
  }
  return p
}
