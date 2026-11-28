import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ─────────────────────────────────────────────────────────────────────────────
// Cabezas paramétricas: una superelipsoide con perfil de anchura w(y).
//
//   x = a·w(y)·c(φ)^e·c(θ)^e     y = b·s(φ)^e     z = d·w(y)·c(φ)^e·s(θ)^e
//
// w(y) se define con 5 puntos de control en y/b = −1, −0.5, 0, 0.5, 1
// interpolados con Catmull-Rom. Permite cualquier perfil facial sin código nuevo.
//
// eRange [min, max]: intervalo del exponente que recorre el slider «Redondeo».
//   sphere: e = 1 fijo.  cylinder/square: rango bajo (caras planas).
//   alien/oval: rango alto (siempre suave).
//
// Limitación mandíbula cuadrada: requeriría e(y) variable (rompe surfaceZ cerrado);
// se implementa con e fijo bajo, que cuadra la silueta pero no tanto el perfil frontal.
// ─────────────────────────────────────────────────────────────────────────────

export const SHAPES = {
  sphere:   { label: 'Esfera',              defaultRounding: 0.35 },
  box:      { label: 'Rectángulo',          defaultRounding: 0.35 },
  pyramid:  { label: 'Pirámide invertida',  defaultRounding: 0.35 },
  oval:     { label: 'Ovalada',             defaultRounding: 0.80 },
  pear:     { label: 'Pera',               defaultRounding: 0.55 },
  diamond:  { label: 'Rombo',              defaultRounding: 0.55 },
  heart:    { label: 'Corazón',            defaultRounding: 0.60 },
  square:   { label: 'Mandíbula cuadrada', defaultRounding: 0.25 },
  cylinder: { label: 'Cilindro',           defaultRounding: 0.15 },
  alien:    { label: 'Alien',              defaultRounding: 0.80 },
}

// w[5]: anchura relativa en y/b = -1 (barbilla), -0.5, 0 (pómulos), 0.5 (sienes), 1 (coronilla)
const DIM = {
  sphere:   { a: 0.96, b: 0.96, d: 0.96, w: [1,    1,     1,    1,    1   ] },
  box:      { a: 0.78, b: 1.0,  d: 0.8,  w: [1,    1,     1,    1,    1   ] },
  pyramid:  { a: 1.0,  b: 1.0,  d: 0.9,  w: [0.22, 0.415, 0.61, 0.805, 1.0] },
  oval:     { a: 0.90, b: 1.08, d: 0.88, w: [0.72, 0.88,  1,    0.96, 0.76], eRange: [0.60, 1.0]  },
  pear:     { a: 1.0,  b: 1.0,  d: 0.88, w: [0.95, 1,     0.88, 0.70, 0.52] },
  diamond:  { a: 1.0,  b: 1.0,  d: 0.88, w: [0.35, 0.74,  1,    0.76, 0.42] },
  heart:    { a: 1.0,  b: 1.0,  d: 0.88, w: [0.20, 0.50,  0.84, 1.02, 0.90] },
  square:   { a: 0.88, b: 1.0,  d: 0.85, w: [1.0,  1.0,   0.95, 0.90, 0.82], eRange: [0.13, 0.42] },
  cylinder: { a: 0.73, b: 1.1,  d: 0.76, w: [0.90, 0.95,  1,    0.98, 0.88], eRange: [0.10, 0.30] },
  alien:    { a: 0.95, b: 1.15, d: 0.90, w: [0.12, 0.28,  0.68, 1.08, 1.38], eRange: [0.65, 1.0]  },
}

const { lerp, clamp } = THREE.MathUtils
const sp = (u, e) => Math.sign(u) * Math.pow(Math.abs(u), e)

/** Exponente de la superelipsoide; cada forma tiene su eRange óptimo. */
const exponent = (shape, rounding) => {
  if (shape === 'sphere') return 1
  const [eMin, eMax] = DIM[shape]?.eRange ?? [0.18, 0.75]
  return lerp(eMin, eMax, clamp(rounding, 0, 1))
}

export const SKIN_DEFAULT = '#e8b494'

/** Spline de Catmull-Rom entre p1 y p2 con tangentes guiadas por p0 y p3. */
function catmullRom(p0, p1, p2, p3, t) {
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t
  )
}

/**
 * Anchura relativa del perfil w[5] a la altura normalizada t = y/b ∈ [−1, 1].
 * Los cinco puntos de control corresponden a t = −1, −0.5, 0, 0.5, 1.
 */
function profileAt(w, t) {
  const u = (clamp(t, -1, 1) + 1) * 2  // [0, 4]
  const i = Math.min(Math.floor(u), 3)   // segmento 0–3
  const f = u - i
  const p0 = w[Math.max(0, i - 1)]
  const p1 = w[i]
  const p2 = w[i + 1]
  const p3 = w[Math.min(4, i + 2)]
  return Math.max(0.01, catmullRom(p0, p1, p2, p3, f))
}

/** n+1 (abierta) o n (cerrada) valores del parámetro t con la curva fn(t) uniformemente espaciada en longitud de arco */
function arcParam(n, fn, t0, t1, closed) {
  const S = 8000
  const ts = new Float64Array(S + 1)
  const L = new Float64Array(S + 1)
  let [px, py] = fn(t0)
  for (let i = 0; i <= S; i++) {
    const t = lerp(t0, t1, i / S)
    const [x, y] = fn(t)
    ts[i] = t
    L[i] = (i ? L[i - 1] : 0) + Math.hypot(x - px, y - py)
    px = x
    py = y
  }
  const count = closed ? n : n + 1
  const out = new Array(count)
  let k = 0
  for (let m = 0; m < count; m++) {
    const target = (m / n) * L[S]
    while (k < S && L[k + 1] < target) k++
    const span = L[k + 1] - L[k] || 1
    out[m] = lerp(ts[k], ts[k + 1], (target - L[k]) / span)
  }
  return out
}

/** Devuelve una copia del perfil w[5] del preset de cada forma. */
export const getShapeW = (shape) => [...(DIM[shape]?.w ?? [1, 1, 1, 1, 1])]

export function makeHead(shape, rounding, wAdj = null) {
  const { a, b, d, w: wBase } = DIM[shape]
  const w = wAdj ?? wBase
  const e = exponent(shape, rounding)

  const widthAt  = (y) => profileAt(w, y / b)
  const cphiAt   = (y) => {
    const s = Math.pow(Math.min(Math.abs(y / b), 0.9999), 1 / e)
    return Math.pow(Math.sqrt(1 - s * s), e)
  }
  const halfWidth = (y) => a * widthAt(y) * cphiAt(y)

  /** profundidad z de la superficie frontal en (x, y) — forma cerrada */
  const surfaceZ = (x, y) => {
    const ww = widthAt(y)
    const c  = cphiAt(y)
    const X  = Math.min(Math.abs(x) / (a * ww * c + 1e-6), 0.9999)
    return d * ww * c * Math.pow(1 - Math.pow(X, 2 / e), e / 2)
  }

  // ── malla ──────────────────────────────────────────────────────────────────
  const NL = 120
  const NT = 160
  const phis = arcParam(NL, (phi) => {
    const y = b * sp(Math.sin(phi), e)
    return [a * widthAt(y) * Math.pow(Math.abs(Math.cos(phi)), e), y]
  }, -Math.PI / 2, Math.PI / 2, false)
  const thetas = arcParam(NT, (th) => [a * sp(Math.cos(th), e), d * sp(Math.sin(th), e)], 0, 2 * Math.PI, true)

  const pos = [0, -b, 0]
  for (let i = 1; i < NL; i++) {
    const phi = phis[i]
    const y = b * sp(Math.sin(phi), e)
    const c = Math.pow(Math.abs(Math.cos(phi)), e)
    const ww = widthAt(y)
    for (let j = 0; j < NT; j++) {
      const th = thetas[j]
      pos.push(a * ww * c * sp(Math.cos(th), e), y, d * ww * c * sp(Math.sin(th), e))
    }
  }
  pos.push(0, b, 0)
  const top = (pos.length / 3) - 1
  const ring = (i) => 1 + (i - 1) * NT

  const idx = []
  for (let j = 0; j < NT; j++) {
    const j1 = (j + 1) % NT
    idx.push(0, ring(1) + j, ring(1) + j1)
    idx.push(top, ring(NL - 1) + j1, ring(NL - 1) + j)
  }
  for (let i = 1; i < NL - 1; i++) {
    for (let j = 0; j < NT; j++) {
      const j1 = (j + 1) % NT
      const A = ring(i) + j, B = ring(i) + j1
      const C = ring(i + 1) + j, D = ring(i + 1) + j1
      idx.push(A, C, B, B, C, D)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const grid = {
    NL, NT, top, ring,
    pos: Float32Array.from(g.attributes.position.array),
    nrm: Float32Array.from(g.attributes.normal.array),
    idx: Uint32Array.from(idx),
  }
  const geometry = toCreasedNormals(g, Math.PI / 5)
  g.dispose()

  // ── rasgos adaptados a cada forma ─────────────────────────────────────────
  const eyeY   = 0.02
  const eyeX   = Math.min(0.3, 0.5 * halfWidth(eyeY))
  const mouthY = -0.46
  const cheekY = -0.22

  const features = {
    eyes:   [-1, 1].map((s) => ({ x: s * eyeX, y: eyeY, width: 0.35, irisRadius: 0.08, irisColor: [96, 125, 84] })),
    brows:  [-1, 1].map((s) => ({ x: s * eyeX, y: 0.3, length: 0.38, thickness: 0.05, archY: 0.05, tilt: 0.1 })),
    // Boca y mejillas acotadas: en caras de barbilla estrecha (corazón, rombo, alien) halfWidth es pequeño ahí
    cheeks: [-1, 1].map((s) => ({ x: s * Math.min(0.48, 0.66 * halfWidth(cheekY)), y: cheekY })),
    mouth:  {
      y: mouthY,
      halfWidth:        Math.min(0.25, 0.55 * halfWidth(mouthY)),
      upperThickness:   0.05,
      lowerThickness:   0.075,
    },
    neckRadius: 0.2,
    nose: { y: -0.2 },
    // Orejas: ángulo de giro acotado a ±0.7 rad para perfiles que cambian de signo (rombo, alien)
    ears: [-1, 1].map((s) => {
      const y = -0.08
      const rawSlope = (halfWidth(y + 0.05) - halfWidth(y - 0.05)) / 0.1
      const slope = clamp(Math.atan(rawSlope), -0.7, 0.7)
      return { x: s * halfWidth(y), y, z: -0.04, rotZ: -s * slope, side: s }
    }),
  }

  const sectionXZ = (y, th) => {
    const c = widthAt(y) * cphiAt(y)
    return [a * c * sp(Math.cos(th), e), d * c * sp(Math.sin(th), e)]
  }

  return { geometry, surfaceZ, features, bottom: -b, grid, sectionXZ }
}
