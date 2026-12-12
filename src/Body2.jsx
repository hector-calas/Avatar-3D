import { SNEAK_HIP, SNEAK_KNEE, SNEAK_LEAN, JOG_RUNW, gaitAt, stanceWeight, stanceTravel, hopAt, jumpAt, GAITS, GAIT_BLEND_S, JUMP } from './gait.js'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { TOPS, BOTTOMS, SHOES, garment, resolveTop, resolveBottom } from './clothes.js'
import { GRAVITY, DEATH_Y } from './ground.js'

// Puntos de la suela en el sistema local del pie, [y, z] en unidades del radio del tobillo
// (talón, bola, dedos, punta). Sirven para hallar el punto más bajo del pie.
const STEP_REACH = 1.4   // lo máximo que una pierna se estira para llegar a un escalón más bajo (u)
const SOLE_PTS = [[-1.3, -0.5], [-1.52, 1.5], [-1.4, 3.0], [-1.15, 4.0]]
const _sole = new THREE.Vector3()
const _supOut = { id: -1 }   // salida de supportFn: qué superficie sostiene el punto
const _fwd = new THREE.Vector3()
const _wp = new THREE.Vector3(), _q = new THREE.Quaternion()
const GROUND_SOFT = 0.08   // «dureza» del punto de apoyo: cuánto cuenta un punto de la suela según su cercanía al suelo (unidades)

/** Resuelve (JᵀJ + λI)·x = b por eliminación gaussiana (n pequeño). */
function solveSmall(M, b, n) {
  const A = M.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let m = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r
    ;[A[c], A[m]] = [A[m], A[c]]
    const d = A[c][c] || 1e-9
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / d
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]
    }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = A[r][n]
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]
    x[r] = s / (A[r][r] || 1e-9)
  }
  return x
}

/** Inclinación del frente del pie respecto al suelo (rad, + = punta arriba). */
const footPitch = (foot) => {
  _fwd.set(0, 0, 1).transformDirection(foot.matrixWorld)
  return Math.asin(Math.max(-1, Math.min(1, _fwd.y)))
}
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a))
/** Rumbo (giro sobre la vertical) del frente del pie, en el espacio del mundo. */
const footYaw = (foot) => {
  _fwd.set(0, 0, 1).transformDirection(foot.matrixWorld)
  return Math.atan2(_fwd.x, _fwd.z)
}

// ── loft: secciones elípticas independientes por nivel ────────────────────────
function loft(levels, segs = 36, opts = null) {
  if (opts && opts.sub > 1) {   // subdivide cada tramo entre niveles (interpolación lineal)
    const fine = []
    for (let i = 0; i < levels.length - 1; i++) {
      for (let s = 0; s < opts.sub; s++) {
        const t = s / opts.sub, A = levels[i], B2 = levels[i + 1]
        fine.push({ y: A.y + (B2.y - A.y) * t, rx: A.rx + (B2.rx - A.rx) * t, rz: A.rz + (B2.rz - A.rz) * t })
      }
    }
    fine.push(levels[levels.length - 1])
    levels = fine
  }
  const nL  = levels.length
  const pos = new Float32Array(nL * (segs + 1) * 3)
  const uv  = new Float32Array(nL * (segs + 1) * 2)
  const idx = []

  for (let i = 0; i < nL; i++) {
    const { y, rx, rz } = levels[i]
    for (let j = 0; j <= segs; j++) {
      const a  = (j / segs) * Math.PI * 2
      const vi = i * (segs + 1) + j
      pos[vi * 3]     = rx * Math.cos(a)
      pos[vi * 3 + 1] = y
      pos[vi * 3 + 2] = rz * Math.sin(a)
      uv[vi * 2]      = j / segs
      uv[vi * 2 + 1]  = i / (nL - 1)
    }
  }
  for (let i = 0; i < nL - 1; i++) {
    for (let j = 0; j < segs; j++) {
      if (opts && opts.skip && opts.skip((levels[i].y + levels[i + 1].y) / 2, ((j + 0.5) / segs) * Math.PI * 2)) continue
      const a = i * (segs + 1) + j
      const b = a + 1
      const c = (i + 1) * (segs + 1) + j
      const d = c + 1
      idx.push(a, d, c, a, b, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv',       new THREE.BufferAttribute(uv,  2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

function lathe(pairs, segs = 32) {
  return new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), segs)
}

export default function Body2({
  bottom        = -0.96,
  neckRadius    = 0.2,
  skin          = '#e8b494',
  topWear       = 'none',      // ver clothes.js
  bottomWear    = 'none',
  shoes         = 'none',
  garmentP      = null,        // ajustes de sastrería por prenda: { [id]: {…} }
  beltOn        = false,
  clothColor    = '#f2f2ee',
  pantsColor    = '#f2f2ee',
  shoeColor     = '#2a2a2e',
  beltColor     = '#141414',
  buttonColor   = '#2b2b2b',

  // ── torso ─────────────────────────────────────────────────────────────────
  shoulderW     = 0.75,
  shoulderD     = 0.38,
  chestD        = 0.42,
  waistW        = 0.44,
  waistD        = 0.26,
  hipW          = 0.65,
  hipD          = 0.38,
  torsoLen      = 0.85,
  neckLen       = 0.22,
  bodyType      = 0.40,

  // ── rasgos de volumen ─────────────────────────────────────────────────────
  bustSize      = 0.0,
  bustSag       = 0.0,
  bustSep       = 0.5,
  bustHeight    = 0.5,
  pectSize      = 0.0,
  glutSize      = 0.0,
  glutRound     = 0.5,
  glutSep       = 0.5,
  glutHeight    = 0.5,
  bellySize     = 0.0,
  bellyLow      = 0.0,

  // ── extremidades ──────────────────────────────────────────────────────────
  upperArmLen   = 0.90,
  forearmLen    = 0.80,
  thighLen      = 1.50,
  shinLen       = 1.30,
  upperArmThick = 1.0,
  forearmThick  = 1.0,
  thighThick    = 1.0,
  shinThick     = 1.0,

  // ── postura estática (se aplica cuando no hay animación activa en ese joint)
  poseArmRaiseR = 0,    // 0=abajo  1=horizontal
  poseArmRaiseL = 0,
  poseArmFwdR   = 0,    // -1=atrás 0=neutral 1=adelante
  poseArmFwdL   = 0,
  poseElbowR    = 0,    // grados: 0=recto … 170
  poseElbowL    = 0,
  poseArmTwistR = 0,    // grados: giro del brazo sobre el eje hombro–codo (+ = hacia fuera)
  poseArmTwistL = 0,
  poseLegFwdR   = 0,    // -20–160 °
  poseLegFwdL   = 0,
  poseLegAbdR   = 0,    // 0–90 ° apertura lateral
  poseLegAbdL   = 0,
  poseKneeR     = 0,    // 0–(-150) °
  poseKneeL     = 0,
  poseLegTwistR = 0,    // grados: giro de la cadera, la pierna gira sobre su eje (+ = hacia fuera)
  poseLegTwistL = 0,
  poseTorsoBend = 0,    // grados: inclinación del tronco, + = hacia delante, − = hacia atrás
  poseTorsoLean = 0,    // grados: inclinación lateral del tronco, + = hacia el lado R (+x)
  poseTorsoTwist = 0,   // grados: giro del tronco sobre la cintura, + = hacia el lado R (+x)
  poseSpeed     = 1,    // multiplica la rapidez con que las articulaciones alcanzan la postura
  poseHipYaw    = 0,    // grados: giro de la pelvis (con las piernas y el tronco), + = hacia el lado R (+x)
  bendRef       = null, // ref donde se publican los giros suavizados (rad) para que la cabeza los siga

  // ── movimiento ────────────────────────────────────────────────────────────
  walking       = false,
  walkSpeed     = 1.0,
  size          = 1,        // escala del avatar entero (la aplica Face al grupo raíz): alturas del salto en el mundo, tiempos más lentos si es grande
  jump          = 0,        // marca de tiempo del último salto pedido (cada valor nuevo dispara un salto)
  gait          = 'walk',   // 'walk' | 'run': qué marcha hace mientras `walking`
  waving        = false,
  waveMode      = 'continuo',
  waveCycles    = 3,
  onWaveDone,
  wavingLeft    = false,
  waveLeftMode  = 'continuo',
  waveLeftCycles = 3,
  onWaveLeftDone,

  // ── anclaje al suelo (null = desactivado) ─────────────────────────────────
  anchorRef     = null,   // grupo que se desplaza en Y (lo posee Face)
  groundY       = null,
  onAdvance     = null,   // (dx, dz): cuánto avanza el avatar en el mundo este fotograma al caminar (lo recibe Face)
  supportFn     = null,   // (x, z, groundY, fall) → altura del soporte bajo ese punto (objetos y borde del piso); null = solo el suelo
  canFall       = false,  // gravedad: sin soporte bajo ningún punto de contacto (fuera del piso) el avatar cae; false = el suelo no se acaba
  onFell        = null,   // () se llama una vez cuando la caída pasa de DEATH_Y (el avatar «muere»)
}) {
  // ── posiciones Y ────────────────────────────────────────────────────────────
  const neckCY    = bottom - neckLen / 2
  const torsoY    = bottom - neckLen
  const waistY    = torsoY - torsoLen
  const shoulderY = torsoY - 0.20

  const UA = upperArmLen
  const FA = forearmLen
  const TH = thighLen
  const SH = shinLen

  const hipJointX = hipW * 0.45
  const hipJointY = waistY - 0.52

  const chestW = shoulderW * 0.90

  // ── radios base de extremidades ─────────────────────────────────────────────
  const _aR0 = 0.088 + bodyType * 0.028
  const _aR1 = 0.098 + bodyType * 0.034
  const _aR2 = 0.062 + bodyType * 0.016
  const _aR3 = 0.070 + bodyType * 0.018
  const _aR4 = 0.044 + bodyType * 0.010
  const _lR0 = 0.115 + bodyType * 0.042
  const _lR1 = 0.128 + bodyType * 0.048
  const _lR2 = 0.080 + bodyType * 0.024
  const _lR3 = 0.092 + bodyType * 0.028
  const _lR4 = 0.048 + bodyType * 0.012

  const uaR0 = _aR0 * upperArmThick
  const uaR1 = _aR1 * upperArmThick
  const uaR2 = _aR2 * upperArmThick
  const faR0 = _aR2 * forearmThick
  const faR1 = _aR3 * forearmThick
  const faR2 = _aR4 * forearmThick
  const thR0 = _lR0 * thighThick
  const thR1 = _lR1 * thighThick
  const thR2 = _lR2 * thighThick
  const shR0 = _lR2 * shinThick
  const shR1 = _lR3 * shinThick
  const shR2 = _lR4 * shinThick

  // ── geometrías ──────────────────────────────────────────────────────────────
  const torsoGeo = useMemo(() => loft([
    { y: 0,               rx: neckRadius * 1.15, rz: neckRadius * 1.10 },
    { y: -0.08,           rx: shoulderW,          rz: shoulderD },
    { y: -0.20,           rx: shoulderW,          rz: shoulderD },
    { y: -0.32,           rx: chestW,             rz: chestD },
    { y: -torsoLen * 0.55,rx: chestW * 0.88,      rz: (chestD + waistD) * 0.52 },
    { y: -torsoLen,       rx: waistW,             rz: waistD },
  ]), [neckRadius, shoulderW, shoulderD, chestW, chestD, waistW, waistD, torsoLen])

  const lowerGeo = useMemo(() => loft([
    { y: 0,     rx: waistW,       rz: waistD },
    { y: -0.22, rx: hipW,         rz: hipD },
    { y: -0.44, rx: hipW * 0.88,  rz: hipD * 0.85 },
    { y: -0.64, rx: hipW * 0.38,  rz: hipD * 0.35 },
  ]), [waistW, waistD, hipW, hipD])

  const upperArmGeo = useMemo(() => lathe([
    [uaR0, 0], [uaR1, -UA * 0.35], [uaR2, -UA],
  ]), [uaR0, uaR1, uaR2, UA])

  const forearmGeo = useMemo(() => lathe([
    [faR0, 0], [faR1, -FA * 0.30], [faR2, -FA],
  ]), [faR0, faR1, faR2, FA])

  const thighGeo = useMemo(() => lathe([
    [thR0, 0], [thR1, -TH * 0.30], [thR2, -TH],
  ]), [thR0, thR1, thR2, TH])

  const shinGeo = useMemo(() => lathe([
    [shR0, 0], [shR1, -SH * 0.25], [shR2, -SH],
  ]), [shR0, shR1, shR2, SH])

  useEffect(() => () => torsoGeo.dispose(),    [torsoGeo])
  useEffect(() => () => lowerGeo.dispose(),    [lowerGeo])
  useEffect(() => () => upperArmGeo.dispose(), [upperArmGeo])
  useEffect(() => () => forearmGeo.dispose(),  [forearmGeo])
  useEffect(() => () => thighGeo.dispose(),    [thighGeo])
  useEffect(() => () => shinGeo.dispose(),     [shinGeo])

  const skinCol = useMemo(() => new THREE.Color(skin), [skin])
  const m  = (rough = 0.72) => <meshStandardMaterial color={skinCol} roughness={rough} />
  // LatheGeometry es un tubo abierto sin tapas → DoubleSide para que no parezca hueco
  const mD = (rough = 0.72) => <meshStandardMaterial color={skinCol} roughness={rough} side={THREE.DoubleSide} />


  // ── ropa: copias infladas de las piezas del cuerpo, en los mismos grupos articulados ──
  const gT = garment(TOPS, topWear, garmentP), gB = garment(BOTTOMS, bottomWear, garmentP)
  const T = gT && resolveTop(gT)
  const B = gB && resolveBottom(gB)
  const SH_ = SHOES[shoes]
  const Tkey = JSON.stringify(T), Bkey = JSON.stringify(B)
  const hasTop = !!(T && T.k), hasBot = !!(B && B.pk), hasShoe = !!(SH_ && SH_.h !== undefined), hasSandal = !!(SH_ && SH_.sandal)
  // tubo de revolución: radios r0,r1(en t1),r2 a lo largo de `len`; usa la fracción `frac` inicial, inflado kA→kB
  const tube = (r0, r1, r2, t1, len, frac, [kA, kB]) => {
    const rAt = (t) => (t < t1 ? r0 + (r1 - r0) * (t / t1) : r1 + (r2 - r1) * ((t - t1) / (1 - t1)))
    return lathe(Array.from({ length: 7 }, (_, n) => { const s = n / 6; const t = s * frac; return [rAt(t) * (kA + (kB - kA) * s), -len * t] }))
  }
  const topKey = hasTop ? [Tkey, neckRadius, shoulderW, shoulderD, chestW, chestD, waistW, waistD, hipW, hipD, torsoLen].join() : ''
  const jacketLv = hasTop ? (() => {
    const k = T.k, ci = T.cinch ?? 0
    const lv = [
      { y: 0,                rx: neckRadius * T.neck, rz: neckRadius * (T.neck - 0.05) },
      { y: -0.08,            rx: shoulderW * k,       rz: shoulderD * (k + 0.07) },
      { y: -0.20,            rx: shoulderW * k,       rz: shoulderD * (k + 0.07) },
      { y: -0.32,            rx: chestW * k,          rz: chestD * (k + 0.05) },
      { y: -torsoLen * 0.55, rx: chestW * 0.88 * (k + 0.03 - ci * 0.5), rz: (chestD + waistD) * 0.52 * (k + 0.09 - ci * 0.5) },
      // bolsa de tela que sobresale por encima del cinturón (kolpos): el torso se abulta y la cintura lo recoge
      ...(T.blouse > 0 ? [{ y: -torsoLen * 0.8, rx: waistW * (k + 0.05 + 0.3 * T.blouse), rz: waistD * (k + 0.15 + 0.6 * T.blouse) }] : []),
      { y: -torsoLen,        rx: waistW * (k + 0.05 - ci - (T.blouse > 0 ? 0.05 : 0)), rz: waistD * (k + 0.15 - ci - (T.blouse > 0 ? 0.05 : 0)) },
      { y: -torsoLen - T.hem, rx: (waistW + (hipW - waistW) * Math.min(1, T.hem / 0.22)) * k, rz: (waistD + (hipD - waistD) * Math.min(1, T.hem / 0.22)) * (k + 0.05) },
    ]
    return T.tube ? lv.slice(2) : lv
  })() : null
  // largo total de la prenda y profundidad de la abertura delantera (en unidades)
  const jLen = torsoLen + (T ? T.hem : 0)
  const openY = hasTop && T.openDepth > 0 ? T.openDepth * jLen * (T.openDepth >= 0.99 ? 1.4 : 1) : 0
  const openA0 = hasTop ? 0.15 + T.openWidth * 0.9 : 0   // semiángulo de la abertura en su parte más ancha (rad)
  const jacketGeo = useMemo(() => {
    if (!hasTop) return null
    const skip = openY > 0 ? (y, a) => {
      const u = -y / openY
      return u < 1 && Math.abs(a - Math.PI / 2) < openA0 * (1 - u)
    } : null
    return loft(jacketLv, openY > 0 ? 160 : 36, openY > 0 ? { sub: 12, skip } : null)
  }, [topKey])   // eslint-disable-line react-hooks/exhaustive-deps
  // cuello: tronco de cono que se abre hacia fuera; con `fold` = 1 queda doblado sobre la prenda (cuello de camisa)
  const collarGeo = useMemo(() => {
    if (!hasTop || T.tube || !(T.collarH > 0)) return null
    const rB = neckRadius * T.neck, h = T.collarH, f = T.collarFold
    const gap = openY > 0 ? 0.2 + openA0 * 0.6 : 0.1
    // perfil: base en la prenda → borde alto (cuello erguido) → punta doblada hacia fuera y abajo
    const pts = [[rB, -0.01], [rB * 1.01, h], [rB * 1.01 + h * 0.8 * f, h * (1 - 0.8 * f)]]
    return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40, gap / 2, Math.PI * 2 - gap)
  }, [topKey])   // eslint-disable-line react-hooks/exhaustive-deps
  // botones: a lo largo de la línea central, bajo la abertura (o desde el cuello si la prenda va cerrada)
  const rzAtY = (y) => {
    const lv = jacketLv
    for (let n = 0; n < lv.length - 1; n++) {
      if (y <= lv[n].y && y >= lv[n + 1].y) { const t = (lv[n].y - y) / (lv[n].y - lv[n + 1].y); return lv[n].rz + (lv[n + 1].rz - lv[n].rz) * t }
    }
    return lv[lv.length - 1].rz
  }
  const buttonPts = !hasTop || !(T.buttons >= 1) ? [] : (() => {
    const y0 = openY > 0 ? -openY - 0.05 : -0.14, y1 = -(jLen - 0.06 - Math.min(0.1, T.hem * 0.3))
    const n = Math.round(T.buttons)
    if (y1 >= y0) return []
    return Array.from({ length: n }, (_, q) => { const y = n === 1 ? (y0 + y1) / 2 : y0 + ((y1 - y0) * q) / (n - 1); return [y, rzAtY(y)] })
  })()

  // falda de la túnica: cuelga de la cintura y se ensancha hasta la rodilla (1) o el tobillo (2); sigue a la pelvis
  // (las piernas se mueven por dentro; con poses extremas —patadas, sentarse— pueden atravesarla)
  const skirtKey = hasTop && T.skirtL > 0.02 ? [Tkey, waistW, waistD, hipW, hipD, TH, SH].join() : ''
  /** Perfil de la falda: `drop` (de la cintura al bajo) y `at(u)` = anillo a la fracción u (0 cadera … 1 bajo). */
  const skirtShape = () => {
    const k = T.k, L = T.skirtL, fl = T.flare
    const drop = 0.52 + TH * Math.min(L, 1) + SH * Math.max(0, L - 1)                     // desde la cintura hasta el bajo
    const rxH = Math.max(hipW * (k + 0.1 + fl), hipW * 0.45 + thR1 * 1.15 + fl * 0.3) + 0.2 * Math.max(0, L - 1)   // el bajo siempre rodea los muslos
    // de delante a atrás, lo bastante ancha para que las piernas pasen al caminar (más cuanto más larga)
    const rzH = Math.max(hipD * k + 0.22 + 0.8 * fl + 0.48 * Math.max(0, L - 1), 0.25 + 0.55 * Math.min(1, drop / (0.52 + TH)))
    const rxP = hipW * (k + 0.02), rzP = hipD * (k + 0.07)
    const mix = (a, b, t) => a + (b - a) * t
    const at = (u) => ({ y: -(0.22 + (drop - 0.22) * u), rx: mix(rxP, rxH, u * u * 0.6 + u * 0.4), rz: mix(rzP, rzH, u * u * 0.6 + u * 0.4) })
    return { drop, at, rxP, rzP }
  }
  // falda de la túnica: cuelga de la cintura y baja hasta la rodilla (1) o el tobillo (2); sigue a la pelvis
  // (las piernas se mueven por dentro; con poses extremas —patadas, sentarse— pueden atravesarla)
  const skirtGeo = useMemo(() => {
    if (!skirtKey) return null
    const ci = T.cinch ?? 0, { at, rxP, rzP } = skirtShape()
    return loft([
      { y: 0, rx: waistW * (T.k + 0.05 - ci - (T.blouse > 0 ? 0.05 : 0)), rz: waistD * (T.k + 0.15 - ci - (T.blouse > 0 ? 0.05 : 0)) },
      { y: -0.22, rx: rxP, rz: rzP },
      at(0.3), at(0.65), at(1),
    ], 44)
  }, [skirtKey])   // eslint-disable-line react-hooks/exhaustive-deps
  // ribete: una banda en el bajo de la falda, un poco más gruesa; usa el color del cinturón
  const trimGeo = useMemo(() => {
    if (!skirtKey || !(T.trim > 0.01)) return null
    const { drop, at } = skirtShape()
    const u0 = Math.min(0.98, Math.max(0.4, (drop - T.trim - 0.22) / (drop - 0.22)))
    return loft([u0, (u0 + 1) / 2, 1].map((u) => { const r = at(u); return { y: r.y, rx: r.rx * 1.015 + 0.006, rz: r.rz * 1.015 + 0.006 } }), 44)
  }, [skirtKey])   // eslint-disable-line react-hooks/exhaustive-deps
  // sobrepliegue: una segunda capa corta sobre el pecho, desde los hombros (peplo)
  const foldGeo = useMemo(() => {
    if (!hasTop || !(T.overfold > 0.02)) return null
    const f = Math.min(T.overfold, 0.95) * torsoLen, lv = jacketLv
    const sample = (y) => {
      for (let n = 0; n < lv.length - 1; n++) if (y <= lv[n].y && y >= lv[n + 1].y) { const t = (lv[n].y - y) / (lv[n].y - lv[n + 1].y); return { rx: lv[n].rx + (lv[n + 1].rx - lv[n].rx) * t, rz: lv[n].rz + (lv[n + 1].rz - lv[n].rz) * t } }
      return { rx: lv[lv.length - 1].rx, rz: lv[lv.length - 1].rz }
    }
    const y0 = T.tube ? -0.22 : -0.1
    return loft([0, 0.25, 0.5, 0.75, 1].map((u) => { const y = y0 - (f - y0 * 0) * u; const r = sample(y); return { y, rx: r.rx * 1.04 + 0.012, rz: r.rz * 1.05 + 0.014 } }), 40)
  }, [topKey, torsoLen])   // eslint-disable-line react-hooks/exhaustive-deps

  const pantsTopGeo = useMemo(() => !hasBot ? null : loft([
    { y: 0,     rx: waistW * (B.pk + 0.03), rz: waistD * (B.pk + 0.13) },
    { y: -0.22, rx: hipW * B.pk,            rz: hipD * (B.pk + 0.05) },
    { y: -0.44, rx: hipW * 0.88 * (B.pk + 0.01), rz: hipD * 0.85 * (B.pk + 0.05) },
    { y: -0.64, rx: hipW * 0.38 * 1.25,     rz: hipD * 0.35 * 1.3 },
  ]), [Bkey, waistW, waistD, hipW, hipD])   // eslint-disable-line react-hooks/exhaustive-deps
  const beltK = (hasTop ? T.k + 0.09 : 1.0) + 0.02
  const beltGeo = useMemo(() => !beltOn ? null : loft([
    { y: 0.05,  rx: waistW * beltK, rz: waistD * (beltK + 0.12) },
    { y: -0.05, rx: waistW * beltK, rz: waistD * (beltK + 0.12) },
  ]), [beltOn, beltK, waistW, waistD])
  const sleeveUGeo = useMemo(() => !(hasTop && T.sleeve[0] > 0) ? null : tube(uaR0, uaR1, uaR2, 0.35, UA, T.sleeve[0], T.sk), [Tkey, uaR0, uaR1, uaR2, UA])   // eslint-disable-line react-hooks/exhaustive-deps
  const sleeveFGeo = useMemo(() => !(hasTop && T.sleeve[1] > 0) ? null : tube(faR0, faR1, faR2, 0.30, FA, T.sleeve[1], T.fk), [Tkey, faR0, faR1, faR2, FA])   // eslint-disable-line react-hooks/exhaustive-deps
  const pantThighGeo = useMemo(() => !hasBot ? null : tube(thR0, thR1, thR2, 0.30, TH, B.thEnd, B.tk), [Bkey, thR0, thR1, thR2, TH])   // eslint-disable-line react-hooks/exhaustive-deps
  const pantShinGeo = useMemo(() => !(hasBot && B.shEnd > 0) ? null : tube(shR0, shR1, shR2, 0.25, SH, B.shEnd, B.sk), [Bkey, shR0, shR1, shR2, SH])   // eslint-disable-line react-hooks/exhaustive-deps
  const bootGeo = useMemo(() => !(hasShoe && SH_.h > 0) ? null : tube(shR0, shR1, shR2, 0.25, SH, 1, [1.22, 1.22]), [shoes, shR0, shR1, shR2, SH])   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => [jacketGeo, collarGeo, skirtGeo, trimGeo, foldGeo, pantsTopGeo, beltGeo, sleeveUGeo, sleeveFGeo, pantThighGeo, pantShinGeo, bootGeo].forEach((g) => g && g.dispose()),
    [jacketGeo, collarGeo, skirtGeo, trimGeo, foldGeo, pantsTopGeo, beltGeo, sleeveUGeo, sleeveFGeo, pantThighGeo, pantShinGeo, bootGeo])
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, side: THREE.DoubleSide })
  const clothMat = useMemo(() => mat(clothColor), [clothColor])
  const foldMat = useMemo(() => mat(new THREE.Color(clothColor).multiplyScalar(0.92)), [clothColor])
  const pantsMat = useMemo(() => mat(pantsColor), [pantsColor])
  const shoeMat = useMemo(() => mat(shoeColor), [shoeColor])
  const beltMat = useMemo(() => mat(beltColor), [beltColor])
  const buttonMat = useMemo(() => mat(buttonColor), [buttonColor])
  useEffect(() => () => { clothMat.dispose(); foldMat.dispose(); pantsMat.dispose(); shoeMat.dispose(); beltMat.dispose(); buttonMat.dispose() }, [clothMat, foldMat, pantsMat, shoeMat, beltMat, buttonMat])

  // ── rasgos de volumen ────────────────────────────────────────────────────────
  const bustR     = bustSize * 0.24
  const bustSepXv = shoulderW * (0.18 + bustSep * 0.20)
  const bustYwv   = torsoY - torsoLen * (0.20 + bustHeight * 0.25) - bustSag * bustR * 0.3
  const bustZwv   = chestD * 0.85 + bustR * 0.3

  const pectR  = pectSize * 0.20
  const pectX  = shoulderW * 0.32
  const pectYw = torsoY - torsoLen * 0.22
  const pectZw = chestD * 0.60 + pectR * 0.3

  const glutR     = glutSize * 0.24
  const glutSepXv = hipW * (0.10 + glutSep * 0.28)
  const glutYwv   = waistY - (0.08 + glutHeight * 0.22)
  const glutZwv   = -(hipD * 0.90 + glutR * 0.4)
  const gSx       = 1.35 - glutRound * 0.45
  const gSy       = 0.65 + glutRound * 0.45
  const gSz       = 0.90 + glutRound * 0.10

  const bellyR   = bellySize * 0.20
  const bellyYwv = waistY - (0.05 + bellyLow * 0.18)
  const bellyZwv = waistD * 0.85 + bellyR * 0.4
  const bellySx  = 1.25 + bellyLow * 0.15
  const bellySy  = 1.10 - bellyLow * 0.15

  // ── refs de animación ───────────────────────────────────────────────────────
  // i=0 → lado izquierdo (s=-1), i=1 → lado derecho (s=1)
  const walkPhase      = useRef(0)
  const gaitW          = useRef(0)         // mezcla 0–1 entre la postura y la marcha (sube al empezar a caminar, baja al parar)
  // marcha con los pies fijos al suelo: velocidad suavizada del cuerpo, qué pies están plantados y dónde (z en el cuerpo)
  const stepLens       = useMemo(() => ({ walk: stanceTravel(thighLen, shinLen, SOLE_PTS, shR2, GAITS.walk), run: stanceTravel(thighLen, shinLen, SOLE_PTS, shR2, GAITS.run) }), [thighLen, shinLen, shR2])   // largo del paso (lo que retrocede el pie de apoyo en el cuerpo)
  const runW           = useRef(0)         // mezcla 0–1 entre caminar y correr (cambia suave al pasar de una a otra)
  const stepDrop       = useRef([0, 0])   // cuánto se estira cada pierna plantada para llegar a SU escalón (u, suavizado)
  const sneakW         = useRef(0)   // 0–1: cuánto está agachado al andar sigiloso (gait = 'sneak')
  const jumpSt         = useRef({ t: Infinity, last: jump })   // salto en curso: segundos desde que empezó (Infinity = ninguno)
  const hopPrev        = useRef(0)         // lo que el salto de la carrera subió el avatar el fotograma anterior
  const fall           = useRef({ v: 0, fell: false, frames: 0 })   // velocidad de caída (u/s) y si ya se avisó de la muerte
  const walkLock       = useRef({ v: 0, planted: [false, false], zt: [0, 0] })
  const poseSt         = useRef([{}, {}])  // ángulos de la POSTURA (sin la marcha) de cada lado: la marcha se mezcla encima
  const wavePhase      = useRef(0)
  const waveCountRef   = useRef(0)
  const waveDoneRef    = useRef(false)
  const waveLeftPhase      = useRef(0)
  const waveLeftCountRef   = useRef(0)
  const waveLeftDoneRef    = useRef(false)
  const bodyRef        = useRef()
  const shoulderRefs   = useRef([null, null])
  const elbowRefs      = useRef([null, null])
  const twistRefs      = useRef([null, null])   // giro del brazo sobre su propio eje (hombro–codo)
  const legTwistRefs   = useRef([null, null])   // giro de la pierna sobre su propio eje (cadera–rodilla)
  const hipRefs        = useRef([null, null])
  const kneeRefs       = useRef([null, null])
  const footRefs       = useRef([null, null])
  const upperRef       = useRef()         // tronco superior (cuello, torso, pecho, brazos)
  const pelvisRef      = useRef()         // pelvis (caderas, glúteos, vientre): gira sobre el pie de apoyo (poseHipYaw)
  const legsRef        = useRef()         // piernas: giran con la pelvis, pero los pies apoyados se corrigen con IK
  const upperPosRef    = useRef()         // tronco superior: sigue la posición de la cintura, pero no su giro
  const ikSaved        = useRef([null, null])   // ángulos de la pierna antes de la IK (para suavizar sin contaminarlos)
  const torsoCur       = useRef({ bend: 0, twist: 0, lean: 0, hipYaw: 0, px: 0, pz: 0 })   // valores suavizados (rad)
  const armPush        = useRef([0, 0])   // abducción extra (rad) para que los brazos no atraviesen el suelo

  useEffect(() => {   // un valor nuevo de `jump` lanza un salto (si no hay otro en curso); en marcha se salta casi sin agacharse
    const J = jumpSt.current
    if (jump && jump !== J.last && J.t >= JUMP.total) J.t = walking ? JUMP.crouchS - JUMP.startMovingS : 0
    J.last = jump
  }, [jump])

  useEffect(() => {
    if (waving) {
      wavePhase.current    = 0
      waveCountRef.current = 0
      waveDoneRef.current  = false
    }
  }, [waving])

  useEffect(() => {
    if (wavingLeft) {
      waveLeftPhase.current    = 0
      waveLeftCountRef.current = 0
      waveLeftDoneRef.current  = false
    }
  }, [wavingLeft])

  // Giro de cadera: la pelvis y las piernas giran sobre la vertical que pasa por el pie de apoyo
  // (o por el punto medio entre los pies si apoyan los dos). El tronco y la cabeza no giran: solo
  // acompañan el desplazamiento de la cintura. Los pies apoyados se mantienen donde estaban (posición
  // y rumbo) corrigiendo cadera, giro de la pierna y rodilla por IK numérica; el pie libre acompaña
  // a la pelvis. El peso de apoyo de cada pie sale de su altura respecto al más bajo.
  const applyHipYaw = (T) => {
    const pv = pelvisRef.current, lg = legsRef.current, body = bodyRef.current, up = upperPosRef.current
    if (!pv || !lg || !body) return
    const th = walking ? 0 : T.hipYaw
    const place = (x, z, r) => { for (const g of [pv, lg]) { g.rotation.y = r; g.position.set(x, 0, z) } }
    if (up) up.position.set(0, 0, 0)
    T.px = 0; T.pz = 0
    place(0, 0, 0)
    if (Math.abs(th) < 1e-3) return

    const feet = footRefs.current, hips = hipRefs.current, knees = kneeRefs.current, tws = legTwistRefs.current
    if (feet.some((f) => !f)) return
    lg.updateMatrixWorld(true)
    const A0 = feet.map((f) => f.getWorldPosition(new THREE.Vector3()))
    const Y0 = feet.map(footYaw)
    const Pitch0 = feet.map(footPitch)
    // altura de la suela más baja de cada pie (el pie trasero toca con la punta: su tobillo está alto)
    const sole = feet.map((f) => {
      let m = Infinity
      for (const [py, pz] of SOLE_PTS) { _sole.set(0, py * shR2, pz * shR2); f.localToWorld(_sole); m = Math.min(m, _sole.y) }
      return m
    })
    const yMin = Math.min(sole[0], sole[1])
    const W = sole.map((y) => Math.max(0, Math.min(1, 1 - (y - yMin) / 0.3)))
    const sw = W[0] + W[1]
    const Pw = new THREE.Vector3()
    for (let i = 0; i < 2; i++) Pw.addScaledVector(A0[i], W[i] / sw)
    const Pl = body.worldToLocal(Pw)
    const c = Math.cos(th), s = Math.sin(th)
    const tx = Pl.x - (c * Pl.x + s * Pl.z)
    const tz = Pl.z - (-s * Pl.x + c * Pl.z)
    place(tx, tz, th)
    if (up) up.position.set(tx, 0, tz)
    T.px = tx; T.pz = tz
    lg.updateMatrixWorld(true)

    const p = new THREE.Vector3()
    for (let i = 0; i < 2; i++) {
      if (W[i] < 0.02) continue
      const hip = hips[i], knee = knees[i], tw = tws[i], foot = feet[i]
      if (!hip || !knee || !tw) continue
      const q = [hip.rotation.x, hip.rotation.z, tw.rotation.y, knee.rotation.x, foot.rotation.x]
      ikSaved.current[i] = q.slice()
      const ev = () => {
        hip.rotation.x = q[0]; hip.rotation.z = q[1]; tw.rotation.y = q[2]; knee.rotation.x = q[3]; foot.rotation.x = q[4]
        hip.updateMatrixWorld(true)
        foot.getWorldPosition(p)
        return footYaw(foot)
      }
      let yaw = ev()
      const pitchF = footPitch(foot)
      const tgt = p.clone().lerp(A0[i], W[i])
      const yawT = yaw + W[i] * wrapPi(Y0[i] - yaw)
      const pitchT = pitchF + W[i] * (Pitch0[i] - pitchF)
      const res = () => { yaw = ev(); return [p.x - tgt.x, p.y - tgt.y, p.z - tgt.z, 1.5 * wrapPi(yaw - yawT), footPitch(foot) - pitchT] }
      for (let it = 0; it < 6; it++) {
        const r0 = res()
        const J = [[], [], [], [], []]   // J[fila][col]
        for (let j = 0; j < 5; j++) {
          const q0 = q[j]; q[j] = q0 + 1e-3
          const r1 = res()
          q[j] = q0
          for (let f = 0; f < 5; f++) J[f][j] = (r1[f] - r0[f]) / 1e-3
        }
        const JtJ = [0, 1, 2, 3, 4].map((a) => [0, 1, 2, 3, 4].map((b) => J.reduce((t, row) => t + row[a] * row[b], 0) + (a === b ? 1e-3 : 0)))
        const Jtr = [0, 1, 2, 3, 4].map((a) => -J.reduce((t, row, f) => t + row[a] * r0[f], 0))
        const dq = solveSmall(JtJ, Jtr, 5)
        for (let j = 0; j < 5; j++) q[j] += Math.max(-0.5, Math.min(0.5, dq[j]))
        q[3] = Math.max(0, Math.min(2.6, q[3]))
        q[4] = Math.max(-1.2, Math.min(1.2, q[4]))   // la rodilla solo se dobla hacia atrás
      }
      ev()
    }
  }

  useFrame((_, dt) => {
    // caminar o correr: `runW` pasa suavemente de uno a otro (y salta de golpe si no se está moviendo)
    runW.current += ((gait === 'run' ? 1 : gait === 'jog' ? JOG_RUNW : 0) - runW.current) * (walking || gaitW.current > 0.001 ? 1 - Math.exp(-dt * 6) : 1)
    sneakW.current += ((gait === 'sneak' && walking ? 1 : 0) - sneakW.current) * (1 - Math.exp(-dt * 5))
    const J = jumpSt.current
    if (J.t < JUMP.total) J.t += Math.min(dt, 0.05) / Math.sqrt(size)
    const jp = J.t < JUMP.total ? jumpAt(J.t) : null
    const rw = runW.current > 0.995 ? 1 : runW.current < 0.005 ? 0 : runW.current
    const G = rw > 0.5 ? GAITS.run : GAITS.walk                  // los parámetros del apoyo son los del modo más cercano
    const rate = GAITS.walk.rate + (GAITS.run.rate - GAITS.walk.rate) * rw
    if (walking) walkPhase.current = (walkPhase.current + dt * walkSpeed * rate) % (Math.PI * 2)
    // la marcha es una capa sobre la postura (src/gait.js): su peso sube al empezar y baja al parar (suavizado con smoothstep)
    gaitW.current = Math.max(0, Math.min(1, gaitW.current + (dt * (walking ? 1 : -1)) / GAIT_BLEND_S))
    const gwl = gaitW.current, gw = gwl * gwl * (3 - 2 * gwl)
    const gt = gw > 0.001 ? gaitAt(walkPhase.current / (Math.PI * 2), rw) : null

    const isWavingActive = waving && !waveDoneRef.current
    if (isWavingActive) {
      const prev = wavePhase.current
      wavePhase.current = (prev + dt * 6.0) % (Math.PI * 2)
      if (wavePhase.current < prev) {
        waveCountRef.current += 1
        if (waveMode === 'ciclos' && waveCountRef.current >= waveCycles) {
          waveDoneRef.current = true
          onWaveDone?.()
        }
      }
    }

    const isWavingLeftActive = wavingLeft && !waveLeftDoneRef.current
    if (isWavingLeftActive) {
      const prev = waveLeftPhase.current
      waveLeftPhase.current = (prev + dt * 6.0) % (Math.PI * 2)
      if (waveLeftPhase.current < prev) {
        waveLeftCountRef.current += 1
        if (waveLeftMode === 'ciclos' && waveLeftCountRef.current >= waveLeftCycles) {
          waveLeftDoneRef.current = true
          onWaveLeftDone?.()
        }
      }
    }

    const p   = walkPhase.current
    const wp  = wavePhase.current
    const wlp = waveLeftPhase.current
    const decay = Math.exp(-dt * 7)
    const k     = 1 - Math.exp(-dt * 8 * Math.max(0.2, poseSpeed))   // factor de aproximación suave

    for (let i = 0; i < 2; i++) {
      const isRight  = i === 1
      const gl = gt ? (isRight ? gt.R : gt.L) : null   // la marcha de este lado
      const ps = poseSt.current[i]

      const hip      = hipRefs.current[i]
      const knee     = kneeRefs.current[i]
      const foot     = footRefs.current[i]
      const shoulder = shoulderRefs.current[i]
      const elbow    = elbowRefs.current[i]

      // la IK del frame anterior deja ángulos corregidos: se vuelve a los de la pose antes de suavizar
      const sv = ikSaved.current[i]
      if (sv && hip && knee && legTwistRefs.current[i]) {
        hip.rotation.x = sv[0]; hip.rotation.z = sv[1]
        legTwistRefs.current[i].rotation.y = sv[2]; knee.rotation.x = sv[3]
        if (footRefs.current[i]) footRefs.current[i].rotation.x = sv[4]
        ikSaved.current[i] = null
      }

      // ── piernas ───────────────────────────────────────────────────────────
      // La postura se suaviza sola (su estado se guarda en `ps`); encima se mezcla la marcha con el peso `gw`.
      {
        if (ps.legOk !== true) { ps.hip = hip ? hip.rotation.x : 0; ps.knee = knee ? knee.rotation.x : 0; ps.foot = foot ? foot.rotation.x : 0; ps.legOk = true }
        const pLeg  = -(isRight ? poseLegFwdR : poseLegFwdL) * Math.PI / 180
        const pKnee = -(isRight ? poseKneeR : poseKneeL) * Math.PI / 180
        ps.hip  += (pLeg  - ps.hip)  * k
        ps.knee += (pKnee - ps.knee) * k
        ps.foot *= decay
        if (hip)  hip.rotation.x  = gl ? ps.hip  * (1 - gw) + gl.hip  * gw : ps.hip
        if (knee) knee.rotation.x = gl ? ps.knee * (1 - gw) + gl.knee * gw : ps.knee
        if (foot) foot.rotation.x = gl ? ps.foot * (1 - gw) + gl.foot * gw : ps.foot
        if (sneakW.current > 0.001) {   // sigiloso: cadera y rodillas flexionadas encima de la marcha
          if (hip)  hip.rotation.x  -= SNEAK_HIP * sneakW.current
          if (knee) knee.rotation.x += SNEAK_KNEE * sneakW.current
          if (foot) foot.rotation.x += (SNEAK_HIP - SNEAK_KNEE) * 0.8 * sneakW.current
        }
        if (jp) {   // el salto manda sobre la postura y la marcha
          if (hip)  hip.rotation.x  += (jp.hip  - hip.rotation.x)  * jp.w
          if (knee) knee.rotation.x += (jp.knee - knee.rotation.x) * jp.w
          if (foot) foot.rotation.x += (-(jp.hip + jp.knee) * 0.8 - foot.rotation.x) * jp.w
        }
      }

      // giro de cadera (la pierna sobre su eje). + = hacia fuera: con la rodilla doblada el
      // gemelo se va hacia fuera. El pie +x gira a −y y el −x a +y (el gemelo sale hacia atrás).
      const legTw = legTwistRefs.current[i]
      if (legTw) {
        const tgt = (isRight ? -poseLegTwistR : poseLegTwistL) * Math.PI / 180
        legTw.rotation.y += (tgt - legTw.rotation.y) * k
      }

      // apertura lateral: siempre hacia la pose, independiente de walking
      const pAbd = isRight ? poseLegAbdR * Math.PI / 180 : -poseLegAbdL * Math.PI / 180
      if (hip) hip.rotation.z += (pAbd - hip.rotation.z) * k

      // ── hombros: saludo tiene prioridad sobre marcha y postura ───────────
      if (shoulder) {
        if (isRight && isWavingActive) {
          ps.armOk = false
          shoulder.rotation.x += (-0.40 - shoulder.rotation.x) * k
          shoulder.rotation.z += ( 1.48 - shoulder.rotation.z) * k
          if (elbow) elbow.rotation.z += ( 1.57 + Math.sin(wp)  * 0.42 - elbow.rotation.z) * k
        } else if (!isRight && isWavingLeftActive) {
          ps.armOk = false
          shoulder.rotation.x += (-0.40 - shoulder.rotation.x) * k
          shoulder.rotation.z += (-1.48 - shoulder.rotation.z) * k
          if (elbow) elbow.rotation.z += (-1.57 - Math.sin(wlp) * 0.42 - elbow.rotation.z) * k
        } else {
          const pushZ   = (groundY != null ? armPush.current[i] : 0)
          const pRaiseZ = isRight ?  poseArmRaiseR * Math.PI / 180 + pushZ : -poseArmRaiseL * Math.PI / 180 - pushZ
          const pFwdX   = isRight ? -poseArmFwdR * Math.PI / 180 : -poseArmFwdL  * Math.PI / 180
          const pElbX   = isRight ? -poseElbowR  * Math.PI / 180 : -poseElbowL  * Math.PI / 180
          if (ps.armOk !== true) { ps.sh = shoulder.rotation.x; ps.el = elbow ? elbow.rotation.x : 0; ps.armOk = true }   // viene de un saludo o del arranque
          shoulder.rotation.x = ps.sh
          shoulder.rotation.x += (pFwdX   - shoulder.rotation.x) * k
          shoulder.rotation.z += (pRaiseZ - shoulder.rotation.z) * k
          ps.sh = shoulder.rotation.x
          const tw = twistRefs.current[i]
          if (tw) {   // + = hacia fuera: el brazo +x gira a +y, el brazo −x a −y
            const target = (isRight ? poseArmTwistR : -poseArmTwistL) * Math.PI / 180
            tw.rotation.y += (target - tw.rotation.y) * k
          }
          if (elbow) {
            elbow.rotation.x = ps.el
            elbow.rotation.x += (pElbX - elbow.rotation.x) * k
            ps.el = elbow.rotation.x
            elbow.rotation.z *= decay  // resetear z (podría venir de un saludo previo)
          }
          if (gl) {   // la marcha mezclada con la postura del brazo
            shoulder.rotation.x = ps.sh * (1 - gw) + gl.shoulder * gw
            if (elbow) elbow.rotation.x = ps.el * (1 - gw) + gl.elbow * gw
          }
          if (jp) {
            shoulder.rotation.x += (jp.shoulder - shoulder.rotation.x) * jp.w
            if (elbow) elbow.rotation.x += (jp.elbow - elbow.rotation.x) * jp.w
          }
        }
      }
    }

    // inclinación del tronco: se acerca a la pedida; la cabeza (en Face) lee el mismo valor
    const T = torsoCur.current
    const d2r = Math.PI / 180
    T.bend   += (poseTorsoBend  * d2r + SNEAK_LEAN * sneakW.current - T.bend)   * k
    T.twist  += (poseTorsoTwist * d2r - T.twist)  * k
    T.lean   += (-poseTorsoLean * d2r - T.lean)   * k   // rotation.z positivo lleva la cabeza a −x: se niega para que + sea el lado R
    T.hipYaw += (poseHipYaw     * d2r - T.hipYaw) * k
    // orden Y→X→Z: primero el giro, luego la inclinación hacia delante en el cuerpo ya girado, y la lateral
    if (upperRef.current) upperRef.current.rotation.set(T.bend + (T.gl = (gt ? gt.lean * gw : 0) + (jp ? jp.bend * jp.w : 0)), T.twist + (gt ? gt.twist * gw : 0), T.lean, 'YXZ')   // + el contragiro de la marcha
    applyHipYaw(T)
    if (bendRef) bendRef.current = T

    // ── marcha con los pies fijos al suelo ─────────────────────────────────────────────────────────────────────────────
    // El cuerpo avanza a una velocidad SUAVIZADA (la media de lo que retrocede el pie de apoyo, no el vaivén de un solo pie) y
    // cada pie, mientras apoya (su fase de apoyo sale del ciclo: stanceWeight), se mantiene quieto en el mundo: su punto de
    // apoyo (la media de la suela ponderada por la cercanía al suelo) se planta donde toca y, como el cuerpo avanza, en el
    // cuerpo retrocede lo mismo; una IK analítica de dos huesos en el plano sagital (ley de cosenos) lleva el tobillo hasta ahí
    // cambiando cadera y rodilla (la altura del tobillo no se toca: de ella se ocupa el anclaje al suelo).
    const L = walkLock.current
    if (onAdvance && gw > 0.001 && footRefs.current[0] && footRefs.current[1] && hipRefs.current[0] && hipRefs.current[1] && kneeRefs.current[0] && kneeRefs.current[1] && bodyRef.current) {
      const body = bodyRef.current
      body.updateMatrixWorld(true)
      const phase = walkPhase.current / (Math.PI * 2)
      const info = [0, 1].map((i) => {
        const f = footRefs.current[i]
        f.getWorldPosition(_wp); body.worldToLocal(_wp); const ankle = { y: _wp.y, z: _wp.z }
        hipRefs.current[i].getWorldPosition(_wp); body.worldToLocal(_wp); const hipP = { y: _wp.y, z: _wp.z }
        const ys = [], zs = []
        for (const [py, pz] of SOLE_PTS) { _wp.set(0, py * shR2, pz * shR2); f.localToWorld(_wp); ys.push(_wp.y); body.worldToLocal(_wp); zs.push(_wp.z) }
        const ym = Math.min(...ys)
        let sw = 0, z = 0
        ys.forEach((y, j) => { const w = Math.exp(-(y - ym) / GROUND_SOFT); sw += w; z += w * zs[j] })
        // cuánto tendría que subir el cuerpo para apoyar esta suela en su soporte (suelo, escalón u objeto)
        let nF = -Infinity
        if (groundY != null) {
          for (const [py, pz] of SOLE_PTS) {
            _sole.set(0, py * shR2, pz * shR2); f.localToWorld(_sole)
            const n = (supportFn ? supportFn(_sole.x, _sole.z, groundY) : groundY) - _sole.y
            if (n > nF) nF = n
          }
        }
        return { ankle, hipP, cz: z / sw, s: stanceWeight(phase + (i === 1 ? 0 : 0.5), G), nF }
      })
      // pies a distinta altura (escaleras, objetos): el cuerpo sube hasta apoyar el pie más alto y el otro estira la pierna hasta su escalón
      const R = Math.max(info[0].nF, info[1].nF)
      // pies que se plantan o se levantan (en el salto, ninguno: el cuerpo sigue avanzando por el aire)
      info.forEach((q, i) => {
        if (jp) L.planted[i] = false
        else if (q.s > 0.5 && !L.planted[i]) { L.planted[i] = true; L.zt[i] = q.cz }
        else if (q.s < 0.02) L.planted[i] = false
      })
      // velocidad del cuerpo: constante, recorrido del pie en el apoyo / duración del apoyo (`stanceCycles` ciclos; un ciclo dura 2π / (rate · walkSpeed) s), con el peso de la mezcla
      L.v = gw * walkSpeed * rate / (2 * Math.PI) * (stepLens.walk / GAITS.walk.stanceCycles * (1 - rw) + stepLens.run / GAITS.run.stanceCycles * rw)
      const dz = L.v * Math.min(dt, 0.05)
      // IK de los pies plantados
      info.forEach((q, i) => {
        if (!L.planted[i]) return
        L.zt[i] -= dz                                               // el cuerpo avanzó dz: el punto fijo del suelo retrocede dz en el cuerpo
        const w = Math.min(1, q.s * gw)
        if (w < 0.01) return
        const want = Number.isFinite(R) && Number.isFinite(q.nF) && !jp ? Math.min(STEP_REACH, Math.max(0, (R - q.nF) / size)) : 0
        stepDrop.current[i] += (want - stepDrop.current[i]) * (1 - Math.exp(-Math.min(dt, 0.05) * 18))
        const ty = q.ankle.y - q.hipP.y - stepDrop.current[i], tz = q.ankle.z + (L.zt[i] - q.cz) - q.hipP.z   // el tobillo desplazado lo que falta al punto de apoyo
        const dMax = (TH + SH) * 0.999, dMin = Math.abs(TH - SH) + 0.02
        const D = Math.max(dMin, Math.min(dMax, Math.hypot(ty, tz)))
        const ck = Math.max(-1, Math.min(1, (D * D - TH * TH - SH * SH) / (2 * TH * SH)))
        const thK = Math.acos(ck)                                   // flexión de la rodilla (positiva: la pierna se dobla hacia atrás)
        const alpha = Math.atan2(-tz, -ty)                          // hacia dónde está el tobillo respecto a la vertical (positivo: detrás)
        const beta = Math.acos(Math.max(-1, Math.min(1, (TH * TH + D * D - SH * SH) / (2 * TH * D))))
        const thH = alpha - beta                                    // el muslo apunta algo más adelante que la línea al tobillo
        const hip = hipRefs.current[i], knee = kneeRefs.current[i], foot = footRefs.current[i]
        hip.rotation.x += (thH - hip.rotation.x) * w
        knee.rotation.x += (thK - knee.rotation.x) * w
        foot.rotation.x += (-(thH + thK) * G.style.footLevel - foot.rotation.x) * w
      })
      body.getWorldQuaternion(_q)
      _fwd.set(0, 0, 1).applyQuaternion(_q)                         // hacia dónde mira el cuerpo, en el mundo
      onAdvance(_fwd.x * dz, _fwd.z * dz)
    } else { L.v = 0; L.planted = [false, false] }

    // bob vertical leve: dos pulsos por ciclo de paso
    if (bodyRef.current) {
      const bobTarget = walking ? 0.013 * Math.abs(Math.sin(p)) : 0
      bodyRef.current.position.y +=
        (bobTarget - bodyRef.current.position.y) * (walking ? 0.35 : 1 - decay)
    }

    // ── anclaje al suelo: sube/baja el avatar para que la suela más baja toque groundY ──
    const lift = anchorRef?.current
    if (groundY == null) { armPush.current[0] = armPush.current[1] = 0; hopPrev.current = 0 }
    if (lift && groundY != null) {
      lift.position.y -= hopPrev.current      // se quita el salto del fotograma anterior: el anclaje se calcula sin él
      lift.updateMatrixWorld(true)            // poses ya actualizadas arriba
      // Cada punto de contacto exige subir lo necesario para quedar sobre SU soporte (el suelo o la
      // cara superior de un objeto): `need` es el mayor de esos desplazamientos. Sin objetos, el
      // soporte es siempre groundY y esto equivale a «la suela más baja toca el suelo».
      // en los primeros fotogramas el avatar aún no está a su altura (la cabeza parte de 0): sin límite de altura para lo que se mueve
      const warm = fall.current.frames++ < 3
      const supportAt = (x, z, y) => (supportFn ? supportFn(x, z, groundY, canFall, _supOut, warm ? NaN : y) : groundY)
      let need = -Infinity, supId = -1   // supId: la superficie que sostiene al avatar (la del punto que más lo sube); −1 = el suelo
      const consider = (r) => { const n = supportAt(_sole.x, _sole.z, _sole.y - r) - (_sole.y - r); if (n > need) { need = n; supId = supportFn ? _supOut.id : -1 } }
      for (let i = 0; i < 2; i++) {
        const foot = footRefs.current[i]
        if (!foot) continue
        for (const [py, pz] of SOLE_PTS) {
          _sole.set(0, py * shR2, pz * shR2)
          foot.localToWorld(_sole)
          consider(0)
        }
      }
      // resto del cuerpo: esferas de contacto (pelvis, muslos, rodillas, hombros).
      // Si alguna queda por debajo de su soporte, todo el avatar sube hasta apoyarla.
      const touch = (obj, x, y, z, r) => {
        if (!obj) return
        _sole.set(x, y, z)
        obj.localToWorld(_sole)
        consider(r)
      }
      touch(bodyRef.current, 0, waistY - 0.58, -hipD * 0.45, 0.12)               // pelvis / glúteos
      for (let i = 0; i < 2; i++) {
        touch(hipRefs.current[i],      0, -TH * 0.30, -thR1 * 0.35, thR1)         // muslo (parte trasera)
        touch(kneeRefs.current[i],     0, 0, 0, Math.max(thR2, shR0) * 1.14)      // rodilla
        touch(kneeRefs.current[i],     0, -SH * 0.5, 0, shR1)                     // pantorrilla
        touch(shoulderRefs.current[i], 0, 0, 0, uaR0)                              // hombro
      }
      let delta = 0
      // durante un salto se conserva la superficie de la que se salió: el avatar sigue su movimiento en el aire (inercia)
      if (!jp) lift.userData.supId = Number.isFinite(need) ? supId : -1
      if (Number.isFinite(need)) { delta = need; lift.position.y += delta; fall.current.v = 0; lift.userData.supported = true }
      else {
        lift.userData.supported = false
        if (canFall && !jp) {   // ningún punto de contacto tiene soporte: cae (v += g·dt); pasada DEATH_Y avisa una vez. En pleno salto no: el arco del salto sigue su curva
          const h = Math.min(dt, 0.05)
          fall.current.v += GRAVITY * h
          lift.position.y -= fall.current.v * h
          if (lift.position.y < DEATH_Y && !fall.current.fell) { fall.current.fell = true; onFell?.() }
        }
      }
      // vuelo de la carrera: entre el despegue de un pie y el aterrizaje del otro el avatar se eleva en arco sobre el anclaje
      hopPrev.current = ((gw > 0.001 && rw > 0.5 && !jp ? hopAt(walkPhase.current / (Math.PI * 2), GAITS.run) * gw * (rw - 0.5) * 2 : 0) + (jp ? jp.h : 0)) * size
      lift.position.y += hopPrev.current
      // brazos: no sostienen el cuerpo; si codo o mano atraviesan el suelo, el hombro los
      // separa lateralmente (como apoyar la mano junto a la cadera al sentarse)
      for (let i = 0; i < 2; i++) {
        let pen = -Infinity
        const lowest = (obj, x, y, z, r) => {
          if (!obj) return
          _sole.set(x, y, z); obj.localToWorld(_sole)
          pen = Math.max(pen, supportAt(_sole.x, _sole.z) - (_sole.y + delta - r))
        }
        lowest(elbowRefs.current[i], 0, 0, 0, uaR2)
        lowest(elbowRefs.current[i], 0, -FA, 0, faR2 * 1.8)
        if (pen > 0) armPush.current[i] = Math.min(1.5, armPush.current[i] + Math.min(0.15, pen * 0.6))
        else if (pen < -0.08) armPush.current[i] = Math.max(0, armPush.current[i] - 0.03)
      }
    }
  })

  return (
    <group ref={bodyRef}>
      <group ref={pelvisRef}>

      {/* ── torso inferior / cadera ── */}
      <mesh position={[0, waistY, 0]} geometry={lowerGeo}>{m()}</mesh>

      {/* ── glúteos (×2 nalgas) ── */}
      {glutSize > 0.01 && [-1, 1].map((s) => (
        <mesh key={s}
          position={[s * glutSepXv, glutYwv, glutZwv]}
          scale={[gSx, gSy, gSz]}>
          <sphereGeometry args={[glutR, 20, 16]} />
          {m(0.80)}
        </mesh>
      ))}

      {/* ── abdomen ── */}
      {bellySize > 0.01 && (
        <mesh position={[0, bellyYwv, bellyZwv]}
          scale={[bellySx, bellySy, 1.0]}>
          <sphereGeometry args={[bellyR, 20, 16]} />
          {m(0.80)}
        </mesh>
      )}

      {hasBot && <mesh position={[0, waistY, 0]} geometry={pantsTopGeo} material={pantsMat} />}
      {skirtGeo && <mesh position={[0, waistY, 0]} geometry={skirtGeo} material={clothMat} />}
      {trimGeo && <mesh position={[0, waistY, 0]} geometry={trimGeo} material={beltMat} />}

      </group>

      {/* ── tronco superior: gira alrededor de la cintura al inclinarse (poseTorsoBend) ── */}
      <group ref={upperPosRef}>
      <group ref={upperRef} position={[0, waistY, 0]}>
        <group position={[0, -waistY, 0]}>
      {/* ── cuello ── */}
      <mesh position={[0, neckCY, 0]}>
        <cylinderGeometry args={[neckRadius, neckRadius * 1.15, neckLen, 32]} />
        {m()}
      </mesh>

      {/* ── torso superior ── */}
      <mesh position={[0, torsoY, 0]} geometry={torsoGeo}>{m()}</mesh>

      {/* ── busto femenino (×2) ── */}
      {bustSize > 0.01 && [-1, 1].map((s) => (
        <mesh key={s}
          position={[s * bustSepXv, bustYwv, bustZwv]}
          rotation={[bustSag * 0.35, 0, 0]}
          scale={[0.90, 1.0 + bustSag * 0.35, 0.78]}>
          <sphereGeometry args={[bustR, 20, 16]} />
          {m(0.75)}
        </mesh>
      ))}

      {/* ── pectoral masculino (×2) ── */}
      {pectSize > 0.01 && [-1, 1].map((s) => (
        <mesh key={s}
          position={[s * pectX, pectYw, pectZw]}
          rotation={[0.20, 0, s * 0.18]}
          scale={[1.50, 0.75, 0.45]}>
          <sphereGeometry args={[pectR, 20, 16]} />
          {m(0.70)}
        </mesh>
      ))}

      {hasTop && <mesh position={[0, torsoY, 0]} geometry={jacketGeo} material={clothMat} />}
      {foldGeo && <mesh position={[0, torsoY, 0]} geometry={foldGeo} material={foldMat} />}
      {collarGeo && <mesh position={[0, torsoY, 0]} geometry={collarGeo} material={clothMat} scale={[1, 1, 0.93]} />}
      {buttonPts.map(([y, rz], q) => (
        <mesh key={q} position={[0, torsoY + y, rz + 0.006]} scale={[1, 1, 0.45]} material={buttonMat}>
          <sphereGeometry args={[0.026, 14, 10]} />
        </mesh>
      ))}
      {beltOn && (
        <>
          <mesh position={[0, waistY, 0]} geometry={beltGeo} material={beltMat} />
          {/* nudo y dos puntas colgando */}
          <mesh position={[0, waistY, waistD * (beltK + 0.12) + 0.01]} material={beltMat}><boxGeometry args={[0.10, 0.11, 0.05]} /></mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.05, waistY - 0.13, waistD * (beltK + 0.12) + 0.03]} rotation={[0.08, 0, s * 0.18]} material={beltMat}>
              <boxGeometry args={[0.055, 0.20, 0.012]} />
            </mesh>
          ))}
        </>
      )}

      {/* ── brazos (×2) — articulados ── */}
      {[-1, 1].map((s, i) => (
        <group key={s}
          ref={(el) => { shoulderRefs.current[i] = el }}
          position={[s * shoulderW, shoulderY, 0]}>
          <mesh>
            <sphereGeometry args={[uaR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          {hasTop && T.sleeve[0] > 0 && <mesh material={clothMat}><sphereGeometry args={[uaR0 * T.sk[0] * 1.02, 20, 16]} /></mesh>}
          <group ref={(el) => { twistRefs.current[i] = el }}>
          <mesh geometry={upperArmGeo}>{mD()}</mesh>
          {sleeveUGeo && <mesh geometry={sleeveUGeo} material={clothMat} />}
          {/* codo */}
          <group ref={(el) => { elbowRefs.current[i] = el }} position={[0, -UA, 0]}>
            <mesh>
              <sphereGeometry args={[Math.max(uaR2, faR0) * 1.12, 18, 14]} />{m()}
            </mesh>
            <mesh geometry={forearmGeo}>{mD()}</mesh>
            {sleeveFGeo && <mesh geometry={sleeveFGeo} material={clothMat} />}
            {sleeveFGeo && <mesh material={clothMat}><sphereGeometry args={[Math.max(uaR2 * T.sk[1], faR0 * T.fk[0]) * 1.05, 18, 14]} /></mesh>}
            {/* muñeca + mano */}
            <group position={[0, -FA, 0]}>
              <mesh>
                <sphereGeometry args={[faR2 * 1.18, 16, 12]} />{m()}
              </mesh>
              <mesh position={[0, -faR2 * 1.6, 0]} scale={[1.0, 0.68, 0.52]}>
                <sphereGeometry args={[faR2 * 2.1, 20, 14]} />{m(0.80)}
              </mesh>
            </group>
          </group>
          </group>
        </group>
      ))}

        </group>
      </group>
      </group>

      {/* ── piernas (×2) — articuladas ── */}
      <group ref={legsRef}>
      {[-1, 1].map((s, i) => (
        <group key={s}
          ref={(el) => { hipRefs.current[i] = el }}
          position={[s * hipJointX, hipJointY, 0]}>
          <mesh>
            <sphereGeometry args={[thR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          <group ref={(el) => { legTwistRefs.current[i] = el }}>
          <mesh geometry={thighGeo}>{mD()}</mesh>
          {hasBot && <mesh geometry={pantThighGeo} material={pantsMat} />}
          {hasBot && <mesh material={pantsMat}><sphereGeometry args={[thR0 * B.tk[0] * 1.02, 20, 16]} /></mesh>}
          {/* rodilla */}
          <group ref={(el) => { kneeRefs.current[i] = el }}
            position={[0, -TH, 0]}>
            <mesh>
              <sphereGeometry args={[Math.max(thR2, shR0) * 1.14, 20, 16]} />{m()}
            </mesh>
            <mesh geometry={shinGeo}>{mD()}</mesh>
            {pantShinGeo && <mesh geometry={pantShinGeo} material={pantsMat} />}
            {bootGeo && <mesh geometry={bootGeo} material={shoeMat} />}
            {hasSandal && [0.42, 0.68].map((t) => {   // correas alrededor de la pantorrilla
              const r = t < 0.25 ? shR0 + (shR1 - shR0) * (t / 0.25) : shR1 + (shR2 - shR1) * ((t - 0.25) / 0.75)
              return <mesh key={t} position={[0, -SH * t, 0]} rotation={[Math.PI / 2, 0, 0]} material={shoeMat}><torusGeometry args={[r * 1.07, 0.018, 8, 24]} /></mesh>
            })}
            {hasBot && B.shEnd > 0 && <mesh material={pantsMat}><sphereGeometry args={[Math.max(thR2 * B.tk[1], shR0 * B.sk[0]) * 1.10, 20, 16]} /></mesh>}
            {/* tobillo + pie */}
            <group ref={(el) => { footRefs.current[i] = el }}
              position={[0, -SH, 0]}>
              <mesh>
                <sphereGeometry args={[shR2 * 1.20, 16, 12]} />{m()}
              </mesh>
              <mesh position={[0, -shR2 * 0.85, shR2 * 1.5]}
                rotation={[-0.22, 0, 0]} scale={[1.05, 0.46, 1.90]}>
                <sphereGeometry args={[shR2 * 1.45, 20, 14]} />{m(0.90)}
              </mesh>
              {hasSandal && (
                <>
                  <mesh position={[0, -shR2 * 0.93, shR2 * 1.5]} rotation={[-0.22, 0, 0]} scale={[1.12, 0.16, 2.0]} material={shoeMat}>
                    <sphereGeometry args={[shR2 * 1.45, 20, 14]} />
                  </mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]} material={shoeMat}><torusGeometry args={[shR2 * 1.28, 0.018, 8, 22]} /></mesh>
                  <mesh position={[0, -shR2 * 0.5, shR2 * 1.3]} rotation={[-0.22, 0, 0]} scale={[1, 0.62, 1]} material={shoeMat}><torusGeometry args={[shR2 * 1.4, 0.018, 8, 22]} /></mesh>
                </>
              )}
              {hasShoe && (
                <mesh position={[0, -shR2 * 0.63, shR2 * 1.5]} rotation={[-0.22, 0, 0]} scale={[1.14, 0.58, 2.0]} material={shoeMat}>
                  <sphereGeometry args={[shR2 * 1.45, 20, 14]} />
                </mesh>
              )}
            </group>
          </group>
          </group>
        </group>
      ))}

      </group>
    </group>
  )
}
