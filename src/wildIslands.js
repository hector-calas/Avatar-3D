import { rand } from './objectTypes/shared.js'
import { islandMotion } from './objectTypes/floating.js'
import { typeDefaults, POS_MAX } from './objects.js'

// ─────────────────────────────────────────────────────────────────────────────
// Islas del vacío (spec: docs/derecha/mundo/fisica_y_efectos.md §7). Islas flotantes que aparecen solas alrededor del piso, al azar,
// y se van al cabo de un rato. No son objetos de la escena (no se guardan, no cuentan en los 100, no se editan): salen de una
// semilla y del reloj de la escena, así que dos pasadas con la misma semilla y el mismo reloj dan las mismas islas (grabación).
//
// Siempre cuadradas (de MIN_SIZE a MAX_SIZE de lado), con la cara superior a la altura del piso (el avatar pasa de una a otra
// andando) y quietas en vertical. Hay TRES carriles; cada carril alterna ciclos de CYCLE s y en cada ciclo, con probabilidad FILL,
// hay una isla que vive de LIFE_MIN a LIFE_MAX s: a la vez hay de 0 a 3. Solo ACCESS (15 %) tienen una trayectoria que el avatar
// puede alcanzar saltando; el resto pasa siempre lejos y sirve de paisaje y de señuelo.
// ─────────────────────────────────────────────────────────────────────────────

export const WILD = {
  LANES: 3,          // máximo de islas a la vez
  CYCLE: 150,        // s de cada ciclo de un carril (los carriles van desfasados un tercio)
  FILL: 0.7,         // probabilidad de que un ciclo tenga isla (si no, ese carril queda vacío hasta el ciclo siguiente)
  LIFE_MIN: 70,      // s que vive una isla: de LIFE_MIN a LIFE_MAX (siempre menos que CYCLE)
  LIFE_MAX: 120,
  ACCESS: 0.15,      // fracción con trayectoria alcanzable
  FADE: 3,           // s que tarda en aparecer o desaparecer (crece o se encoge)
  MIN_SIZE: 10,      // lado de la losa, u
  MAX_SIZE: 20,
  THICK: 0.5,        // grosor de la losa, u (su cara superior queda a la altura del piso)
  REACH: 3.5,        // u: hueco máximo entre el borde de la losa y el del piso para saltar a ella corriendo (alcance ≈ 5,3 con margen)
  NEAR_S: 4,         // s mínimos con hueco ≤ REACH para ser «alcanzable» (si no, pasa de largo demasiado rápido)
  MIN_GAP: 0.5,      // u: ninguna isla se acerca al piso más que esto
  FAR_GAP: 6.5,      // u: las inalcanzables pasan siempre más lejos que esto
}

const STEP = 0.5   // s entre muestras al evaluar una trayectoria

/**
 * Hueco entre el borde de una losa cuadrada de lado `s` centrada en (cx, cy) y el borde del piso (disco de radio R o cuadrado de
 * semilado R): negativo si se pisan. La losa no gira, así que la distancia al disco es la del rectángulo al origen.
 */
export function wildGap(cx, cy, s, floorSize, floorShape) {
  const h = s / 2, dx = Math.abs(cx) - h, dy = Math.abs(cy) - h
  return floorShape === 'square' ? Math.max(dx, dy) - floorSize : Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - floorSize
}

/** Evalúa la trayectoria de una isla en [t0, t1]: { minGap, near } (hueco mínimo con el piso y segundos con hueco ≤ REACH). */
function evalTrajectory(o, floorSize, floorShape, t0, t1) {
  let minGap = Infinity, near = 0
  for (let t = Math.max(0, t0); t <= t1; t += STEP) {
    const m = islandMotion(o.params, t), g = wildGap(o.x + m.x, o.y + m.y, o.params.size, floorSize, floorShape)
    if (g < minGap) minGap = g
    if (g <= WILD.REACH) near += STEP
  }
  return { minGap, near }
}

/** Intenta una isla candidata; `want` = 'reach' | 'far'. Devuelve el objeto y su clasificación real. */
function candidate(seed, lane, c, attempt, want, t0, t1, floorSize, floorShape) {
  const r = rand(((seed * 73856093) ^ (lane * 19349663) ^ (c * 40503) ^ (attempt * 83492791)) >>> 0)
  const reach = want === 'reach'
  const params = typeDefaults('island')
  params.shape = 'square'
  params.size = Math.round((WILD.MIN_SIZE + r() * (WILD.MAX_SIZE - WILD.MIN_SIZE)) * 2) / 2
  params.thick = WILD.THICK
  params.moves = true
  params.bob = 0   // siempre a la altura del piso
  params.seed = Math.floor(r() * 1000)
  params.speed = Math.round((reach ? 0.3 + r() * 0.3 : 0.3 + r() * 0.5) * 20) / 20
  params.travel = Math.round((reach ? 3 + r() * 4 : 4 + r() * 6) * 2) / 2
  const ang = r() * Math.PI * 2, ux = Math.cos(ang), uy = Math.sin(ang)
  // distancia del centro de la trayectoria al del piso: la alcanzable pasa cerca del borde; la otra, lejos (por bisección sobre el hueco)
  const g0 = reach ? 1.5 + params.travel * (0.4 + 0.5 * r()) : WILD.FAR_GAP + params.travel + 1 + r() * 8
  let lo = 0, hi = POS_MAX * 1.6
  for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (wildGap(mid * ux, mid * uy, params.size, floorSize, floorShape) < g0) lo = mid; else hi = mid }
  const D = (lo + hi) / 2
  const clampP = (v) => Math.max(-POS_MAX, Math.min(POS_MAX, Math.round(v * 10) / 10))
  const o = {
    id: `w${lane}_${c}`, type: 'island', visible: true, wild: { lane, c, t0, t1, reach: false },
    x: clampP(D * ux), y: clampP(D * uy), lift: -params.thick,   // cara superior = altura del piso (lift negativo: solo lo usan estas islas)
    yaw: 0, scale: 1, color: '#6f9a4e', color2: '#7d6e60', color3: '#ffffff', params,
  }
  const ev = evalTrajectory(o, floorSize, floorShape, t0, t1)
  const ok = ev.minGap >= WILD.MIN_GAP
  return { o, ok, isReach: ok && ev.minGap <= WILD.REACH && ev.near >= WILD.NEAR_S, isFar: ok && ev.minGap >= WILD.FAR_GAP }
}

const cache = new Map()
/**
 * La isla del carril `lane` en su ciclo `c`, o null si ese ciclo queda vacío. Determinista: misma semilla y mismo piso → misma isla.
 * Nace en un instante al azar dentro del ciclo y vive entre LIFE_MIN y LIFE_MAX s.
 */
export function wildIsland(seed, lane, c, floorSize, floorShape = 'disc') {
  const key = `${seed}|${lane}|${c}|${floorSize}|${floorShape}`
  if (cache.has(key)) return cache.get(key)
  const r = rand(((seed * 2654435761) ^ (lane * 40503) ^ (c * 99991)) >>> 0)
  let res = null
  if (r() < WILD.FILL) {
    const life = WILD.LIFE_MIN + r() * (WILD.LIFE_MAX - WILD.LIFE_MIN)
    const t0 = (c * WILD.CYCLE) + (lane * WILD.CYCLE) / WILD.LANES + r() * (WILD.CYCLE - life), t1 = t0 + life
    const want = r() < WILD.ACCESS ? 'reach' : 'far'
    let best = null
    for (let k = 0; k < 40; k++) {
      const cand = candidate(seed, lane, c, k, want, t0, t1, floorSize, floorShape)
      if (cand.ok && (want === 'reach' ? cand.isReach : cand.isFar)) { best = cand; break }
      if (!best && cand.ok) best = cand
    }
    if (!best) best = candidate(seed, lane, c, 0, 'far', t0, t1, floorSize, floorShape)
    best.o.wild.reach = want === 'reach' && best.isReach
    res = best.o
  }
  if (cache.size > 400) cache.clear()
  cache.set(key, res)
  return res
}

/** Las islas vivas en el instante `t` (de 0 a LANES). */
export function wildAt(seed, t, floorSize, floorShape = 'disc') {
  if (!floorSize) return []
  const out = []
  for (let lane = 0; lane < WILD.LANES; lane++) {
    const c = Math.floor((t - (lane * WILD.CYCLE) / WILD.LANES) / WILD.CYCLE)
    const o = wildIsland(seed, lane, c, floorSize, floorShape)
    if (o && t >= o.wild.t0 && t < o.wild.t1) out.push(o)
  }
  return out
}

/** Escala de aparición/desaparición de una isla en el instante t (0 a 1). */
export function wildFade(o, t) {
  const { t0, t1 } = o.wild
  return Math.max(0.001, Math.min(1, (t - t0) / WILD.FADE, (t1 - t) / WILD.FADE))
}
