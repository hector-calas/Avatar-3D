import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// Cortes de pelo procedimentales. Todos se construyen sobre la rejilla de la
// cabeza (headShapes.js), así que se adaptan a la esfera, la caja o la pirámide.
//
//   cascarón : cada vértice de la cabeza se desplaza a lo largo de su normal una
//              distancia T·r, con r = suavizado(y − línea de nacimiento). Donde
//              r = 0 el pelo se "hunde" en la piel y no hay costura.
//   cortina  : lámina vertical que cuelga del cascarón (pelo largo).
//   cresta   : cinta elevada a lo largo del meridiano (mohicano).
//   coleta   : cilindro cónico con goma.
// ─────────────────────────────────────────────────────────────────────────────
export const HAIRS = {
  none: { label: 'Sin pelo' },
  short: { label: 'Corto' },
  bangs: { label: 'Flequillo' },
  long: { label: 'Largo' },
  mohawk: { label: 'Mohicano' },
  afro: { label: 'Voluminoso' },
  pony: { label: 'Coleta' },
  quiff: { label: 'Tupé con mechón' },
  parted: { label: 'Raya al medio con vuelos' },
  custom: { label: 'Personalizado' },
  // peinados de uso típicamente femenino (se muestran aparte en la pestaña Rostro)
  bob: { label: 'Media melena', f: true },
  longfringe: { label: 'Largo con flequillo', f: true },
  wavy: { label: 'Ondulado', f: true },
  bun: { label: 'Moño', f: true },
  pigtails: { label: 'Dos coletas', f: true },
  braid: { label: 'Trenza', f: true },
}
export const HAIR_DEFAULT = '#2b1d17'

/**
 * Peluquería paramétrica: peinado «Personalizado». [grupo, [[clave, etiqueta, mín, máx, paso, valor por defecto], …]]
 * Las unidades son las de la cabeza (≈ 1 = el radio de la cabeza); las alturas van de −1 (barbilla) a 1 (coronilla).
 */
export const HAIR_CTRL = [
  ['Volumen', [
    ['vol', 'Grosor general', 0.04, 0.3, 0.005, 0.12],
    ['top', 'Volumen de la coronilla', 0, 0.4, 0.01, 0.2],
    ['topFront', 'Volumen: atrás ↔ delante', 0, 1, 0.05, 1],
  ]],
  ['Línea de nacimiento', [
    ['front', 'Altura de la frente', 0.1, 0.7, 0.01, 0.46],
    ['side', 'Altura en las sienes', -0.2, 0.5, 0.01, 0.3],
    ['back', 'Largo por detrás (nuca)', -1, 0.2, 0.01, -0.8],
    ['sideburn', 'Largo de las patillas', 0, 0.9, 0.01, 0.6],
    ['sideburnW', 'Ancho de las patillas', 0.05, 0.35, 0.01, 0.2],
  ]],
  ['Raya', [
    ['part', 'Profundidad de la raya', 0, 1, 0.05, 0.6],
    ['partX', 'Posición de la raya (← →)', -0.5, 0.5, 0.01, 0],
  ]],
  ['Vuelos / flequillo', [
    ['wings', 'Tamaño de los vuelos', 0, 1.3, 0.05, 1],
    ['wingSpread', 'Alcance lateral', 0.3, 1, 0.01, 0.8],
    ['wingY', 'Altura de arranque', 0.5, 1, 0.01, 0.86],
    ['wingDrop', 'Caída hacia los lados', 0, 0.6, 0.01, 0.3],
    ['wingCurl', 'Curvatura de la punta', 0, 0.4, 0.01, 0.12],
    ['wingSweep', 'Reparto: izquierda ← → derecha', -1, 1, 0.05, 0],
    ['shine', 'Contraste de los mechones', 1, 2, 0.05, 1.4],
  ]],
  ['Melena', [
    ['length', 'Largo de la melena', 0, 1, 0.01, 0],
    ['flare', 'Apertura hacia fuera', 0, 0.4, 0.01, 0.12],
    ['wave', 'Ondulación', 0, 0.3, 0.01, 0],
    ['jitter', 'Borde irregular', 0, 1, 0.05, 0.5],
  ]],
]
export const HAIR_PARAMS_DEFAULT = Object.fromEntries(HAIR_CTRL.flatMap(([, items]) => items.map(([k, , , , , d]) => [k, d])))

/** Puntos de partida de la peluquería (solo cambian los valores que indican). */
export const HAIR_PRESETS = {
  'Raya con vuelos': {},
  'Tupé lateral': { part: 0, wingSweep: 1, wings: 0.9, partX: 0 },
  'Corto': { vol: 0.08, top: 0, front: 0.64, side: 0.3, back: 0.02, sideburn: 0, part: 0, wings: 0 },
  'Corto con raya': { vol: 0.09, top: 0.05, front: 0.55, back: 0.02, sideburn: 0.2, part: 0.8, partX: -0.2, wings: 0 },
  'Melena con raya': { top: 0.05, back: -0.5, sideburn: 0, part: 0.8, wings: 0, length: 0.7 },
}

const { lerp, smoothstep } = THREE.MathUtils

/** 1 = frente, 0 = lados, −1 = nuca (sin depender de las dimensiones de la cabeza) */
const frontness = (x, z) => z / (Math.hypot(x, z) + 1e-6)
const mix3 = (f, front, side, back) => (f >= 0 ? lerp(side, front, f) : lerp(side, back, -f))

// altura de la línea de nacimiento según la orientación (f)
const HAIRLINE = {
  short: (f) => mix3(f, 0.64, 0.3, 0.02),
  bangs: (f) => (f >= 0 ? lerp(0.3, 0.5, smoothstep(f, 0, 0.45)) : lerp(0.3, 0.02, -f)),
  long: (f) => (f < 0.45 ? -0.45 : lerp(-0.45, 0.62, smoothstep(f, 0.45, 0.85))),
  afro: (f) => mix3(f, 0.52, 0.0, -0.35),
  pony: (f) => mix3(f, 0.64, 0.3, 0.02),
}
HAIRLINE.quiff = (f) => (f >= 0 ? lerp(0.3, 0.46, smoothstep(f, 0, 0.45)) - 0.62 * Math.exp(-(((f - 0.27) / 0.2) ** 2)) : lerp(0.3, -0.8, smoothstep(-f, 0, 0.7)))   // patillas delante de las orejas
HAIRLINE.parted = HAIRLINE.quiff
HAIRLINE.bob = HAIRLINE.long
HAIRLINE.wavy = HAIRLINE.long
HAIRLINE.longfringe = (f) => (f < 0.45 ? -0.45 : lerp(-0.45, 0.3, smoothstep(f, 0.45, 0.85)))   // flequillo hasta la frente
HAIRLINE.bun = HAIRLINE.pony
HAIRLINE.pigtails = HAIRLINE.pony
HAIRLINE.braid = HAIRLINE.pony
// grosor máximo (incluye DELTA: el pelo arranca hundido en la piel y emerge por interpolación)
const DELTA = 0.025
const THICK = { short: 0.08, bangs: 0.085, long: 0.085, afro: 0.33, pony: 0.08 }
Object.assign(THICK, { quiff: 0.12, parted: 0.12, bob: 0.085, wavy: 0.09, longfringe: 0.085, bun: 0.08, pigtails: 0.08, braid: 0.08 })
const EDGE = 0.08

const finish = (pos, col, idx) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** brillo por mechones: pequeñas variaciones de luminosidad a lo largo del cabello */
const strand = (a, y, curly) =>
  curly
    ? 1 + 0.12 * Math.sin(a * 20 + y * 9) * Math.sin(y * 16 + a * 5)
    : 1 + 0.09 * Math.sin(a * 16 + y * 2.5) + 0.05 * Math.sin(a * 41 + 1.3)

function shell(head, style, base, o = {}) {
  const { pos, nrm, idx } = head.grid
  const nv = pos.length / 3
  const H = o.H ?? HAIRLINE[style]
  const T = o.T ?? THICK[style]
  const curly = style === 'afro'
  const out = new Float32Array(pos.length)
  const col = new Float32Array(pos.length)
  const t = new Float32Array(nv)
  const c = new THREE.Color()

  for (let v = 0; v < nv; v++) {
    const x = pos[3 * v]
    const y = pos[3 * v + 1]
    const z = pos[3 * v + 2]
    const r = smoothstep(y - H(frontness(x, z)), 0, EDGE)
    let th = T * r
    if (curly) th += 0.05 * r * Math.sin(9 * x + 1.3) * Math.sin(9 * y) * Math.sin(9 * z + 0.7)
    if (style === 'parted') th -= 0.35 * Math.exp(-((x / 0.045) ** 2)) * smoothstep(frontness(x, z), 0, 0.4)   // raya al medio
    if (style === 'quiff' || style === 'parted') th += 0.2 * r * smoothstep(y, 0.1, 0.8) * smoothstep(frontness(x, z), -0.3, 0.5)   // volumen del tupé
    if (o.mod) th = o.mod(th, x, y, z, r, frontness(x, z))
    th -= DELTA
    t[v] = th
    out[3 * v] = x + nrm[3 * v] * th
    out[3 * v + 1] = y + nrm[3 * v + 1] * th
    out[3 * v + 2] = z + nrm[3 * v + 2] * th
    c.copy(base).multiplyScalar(strand(Math.atan2(z, x), y, curly))
    col[3 * v] = c.r
    col[3 * v + 1] = c.g
    col[3 * v + 2] = c.b
  }
  const keep = []
  for (let i = 0; i < idx.length; i += 3) {
    if (Math.max(t[idx[i]], t[idx[i + 1]], t[idx[i + 2]]) > 0) keep.push(idx[i], idx[i + 1], idx[i + 2])
  }
  return finish(out, col, keep)
}

/** pelo largo: lámina que cuelga de la línea de nacimiento trasera, sin tapar la cara */
function curtain(head, base, { yEnd: yEnd0 = -1.85, flare = 0.12, wave = 0, jitter = 1 } = {}) {
  const Y0 = -0.3
  const M = 64
  const K = 14
  const th0 = Math.PI - Math.asin(0.45) // fuera del arco frontal
  const th1 = 2 * Math.PI + Math.asin(0.45)
  const pos = new Float32Array((M + 1) * (K + 1) * 3)
  const col = new Float32Array(pos.length)
  const c = new THREE.Color()
  const idx = []
  for (let m = 0; m <= M; m++) {
    const th = lerp(th0, th1, m / M)
    const [x0, z0] = head.sectionXZ(Y0, th)
    const r0 = Math.hypot(x0, z0)
    const yEnd = yEnd0 + jitter * (0.1 * Math.sin(m * 1.7) + 0.06 * Math.sin(m * 0.5))
    for (let k = 0; k <= K; k++) {
      const u = k / K
      const s = 1 + (THICK.long - DELTA + 0.02) / r0 + flare * Math.pow(u, 1.4) + wave * u * Math.sin(u * 11 + m * 0.45)
      const o = (m * (K + 1) + k) * 3
      pos[o] = x0 * s
      pos[o + 1] = lerp(Y0, yEnd, u)
      pos[o + 2] = z0 * s
      c.copy(base).multiplyScalar(1 + 0.1 * Math.sin(m * 2.3) + 0.05 * Math.sin(m * 0.9 + u * 3))
      col[o] = c.r
      col[o + 1] = c.g
      col[o + 2] = c.b
    }
  }
  for (let m = 0; m < M; m++) {
    for (let k = 0; k < K; k++) {
      const A = m * (K + 1) + k
      const B = A + 1
      const C = (m + 1) * (K + 1) + k
      const D = C + 1
      idx.push(A, B, C, B, D, C)
    }
  }
  return finish(pos, col, idx)
}

/** mohicano: cinta elevada a lo largo del meridiano, de la frente a la nuca */
function mohawk(head, base) {
  const { NL, NT, top, ring, pos: P, nrm: N } = head.grid
  const jF = NT / 4 // columna frontal (x = 0)
  const jB = (3 * NT) / 4 // columna trasera (x = 0)
  const path = []
  for (let i = 1; i < NL; i++) {
    const v = ring(i) + jF
    if (P[3 * v + 1] > 0.55) path.push(v)
  }
  path.push(top)
  for (let i = NL - 1; i >= 1; i--) {
    const v = ring(i) + jB
    if (P[3 * v + 1] > 0.0) path.push(v)
  }
  const K = path.length
  const W = 0.09
  const pos = new Float32Array(K * 4 * 3)
  const col = new Float32Array(pos.length)
  const idx = []
  const c = new THREE.Color()
  path.forEach((v, k) => {
    const px = P[3 * v]
    const py = P[3 * v + 1]
    const pz = P[3 * v + 2]
    const n = [N[3 * v], N[3 * v + 1], N[3 * v + 2]]
    const spike = k % 2 ? 0.78 : 1
    const h = 0.36 * Math.pow(Math.sin((Math.PI * (k + 0.5)) / K), 0.7) * spike
    const pts = [
      [px - W, py, pz],
      [px - W * 0.5 + n[0] * h, py + n[1] * h, pz + n[2] * h],
      [px + W * 0.5 + n[0] * h, py + n[1] * h, pz + n[2] * h],
      [px + W, py, pz],
    ]
    pts.forEach((p, q) => {
      const o = (k * 4 + q) * 3
      pos[o] = p[0]
      pos[o + 1] = p[1]
      pos[o + 2] = p[2]
      c.copy(base).multiplyScalar(q === 1 || q === 2 ? 1.12 : 0.9)
      col[o] = c.r
      col[o + 1] = c.g
      col[o + 2] = c.b
    })
  })
  for (let k = 0; k < K - 1; k++) {
    for (let q = 0; q < 3; q++) {
      const A = k * 4 + q
      const B = A + 1
      const C = (k + 1) * 4 + q
      const D = C + 1
      idx.push(A, B, C, B, D, C)
    }
  }
  idx.push(0, 1, 2, 0, 2, 3)
  const e = (K - 1) * 4
  idx.push(e, e + 1, e + 2, e, e + 2, e + 3)
  return finish(pos, col, idx)
}

/** coleta: cono truncado colgando de la nuca, con goma */
function ponytail(head, base) {
  const zb = -head.surfaceZ(0, 0.3)
  const m = new THREE.Matrix4().makeTranslation(0, 0.3, zb - 0.04).multiply(new THREE.Matrix4().makeRotationX(0.3))
  const make = (geo, color) => {
    geo.deleteAttribute('uv')
    geo.applyMatrix4(m)
    const n = geo.attributes.position.count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      col[3 * i] = color.r
      col[3 * i + 1] = color.g
      col[3 * i + 2] = color.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return geo
  }
  const tail = new THREE.CylinderGeometry(0.24, 0.06, 1.25, 12, 6, true)
  tail.translate(0, -0.62, 0)
  const tie = new THREE.TorusGeometry(0.25, 0.055, 8, 18)
  tie.rotateX(Math.PI / 2)
  tie.translate(0, -0.06, 0)
  return [make(tail, base.clone().multiplyScalar(1.05)), make(tie, new THREE.Color('#c0392b'))]
}

/** pone color a una geometría ya construida (sin UV) y la lleva a su sitio */
function paint(geo, matrix, color) {
  geo.deleteAttribute('uv')
  if (matrix) geo.applyMatrix4(matrix)
  const n = geo.attributes.position.count
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    col[3 * i] = color.r
    col[3 * i + 1] = color.g
    col[3 * i + 2] = color.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return geo
}

/** moño alto: esfera sobre la parte trasera de la coronilla, con goma */
function bun(head, base) {
  const b = -head.bottom
  const y = b * 0.8
  const [, z] = head.sectionXZ(y, 1.5 * Math.PI)   // la forma varía mucho arriba: el moño se apoya sobre la coronilla
  const ball = new THREE.SphereGeometry(0.3, 20, 14)
  ball.scale(1, 0.9, 1)
  const m = new THREE.Matrix4().makeTranslation(0, b * 0.97 + 0.2, z * 0.55)
  const tie = new THREE.TorusGeometry(0.22, 0.04, 8, 18)
  tie.rotateX(Math.PI / 2 - 0.3)
  return [paint(ball, m, base.clone().multiplyScalar(1.05)), paint(tie, new THREE.Matrix4().makeTranslation(0, b * 0.97 - 0.02, z * 0.55), new THREE.Color('#c0392b'))]
}

/** dos coletas: dos colas cortas a cada lado de la nuca, abiertas hacia fuera */
function pigtails(head, base) {
  const out = []
  for (const s of [-1, 1]) {
    const th = 1.5 * Math.PI + s * 0.95
    const [x, z] = head.sectionXZ(0.35, th)
    const m = new THREE.Matrix4()
      .makeTranslation(x * 0.97, 0.35, z * 0.97)
      .multiply(new THREE.Matrix4().makeRotationZ(s * 0.38))
      .multiply(new THREE.Matrix4().makeRotationX(0.25))
    const tail = new THREE.CylinderGeometry(0.17, 0.05, 1.0, 12, 6, true)
    tail.translate(0, -0.5, 0)
    const tie = new THREE.TorusGeometry(0.18, 0.045, 8, 16)
    tie.rotateX(Math.PI / 2)
    tie.translate(0, -0.05, 0)
    out.push(paint(tail, m, base.clone().multiplyScalar(1.05)), paint(tie, m, new THREE.Color('#c0392b')))
  }
  return out
}

/** trenza: cadena de segmentos que baja por la nuca y se pega a la espalda */
function braid(head, base) {
  const out = []
  const N = 12
  for (let i = 0; i < N; i++) {
    const y = 0.25 - i * 0.19
    const yy = Math.max(-0.55, Math.min(0.55, y))
    const [, zh] = head.sectionXZ(yy, 1.5 * Math.PI)
    const z = lerp(zh - 0.1, -0.42, smoothstep(-y, 0.5, 1.5))
    const x = (i % 2 ? 1 : -1) * 0.03
    const r = 0.16 * (1 - 0.035 * i)
    const seg = new THREE.SphereGeometry(r, 12, 9)
    seg.scale(1, 1.25, 0.95)
    out.push(paint(seg, new THREE.Matrix4().makeTranslation(x, y, z), base.clone().multiplyScalar(i % 2 ? 1.12 : 0.88)))
  }
  const end = new THREE.TorusGeometry(0.09, 0.03, 8, 14)
  end.rotateX(Math.PI / 2)
  out.push(paint(end, new THREE.Matrix4().makeTranslation(0, 0.25 - N * 0.19 + 0.05, -0.42), new THREE.Color('#c0392b')))
  return out
}

/** mechón de flequillo: arco de elipsoides que sale de la frente y barre hacia un lado (+x) */
function lock(head, base) {
  const out = []
  const N = 10
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1)
    const x = lerp(-0.3, 0.72, t)
    const y = 0.84 - 0.36 * Math.pow(t, 1.2)
    let z = head.surfaceZ(x, y)
    if (!Number.isFinite(z)) z = 0.3
    const r = lerp(0.27, 0.09, Math.pow(t, 1.1))
    const g = new THREE.SphereGeometry(r, 12, 9)
    g.scale(1.45, 1, 1)
    out.push(paint(g, new THREE.Matrix4().makeTranslation(x, y, z + 0.13 + 0.06 * (1 - t)), base.clone().multiplyScalar(i % 2 ? 1.5 : 1.15)))
  }
  return out
}

/** vuelos laterales: dos mechones simétricos que salen de la raya y se abren hacia los lados, con la punta curvada hacia arriba */
const WING_DEFAULT = { wings: 1, wingSpread: 0.8, wingY: 0.86, wingDrop: 0.3, wingCurl: 0.12, wingSweep: 0, shine: 1.4, partX: 0 }
function wings(head, base, p = WING_DEFAULT) {
  const out = []
  const N = 10
  for (const sg of [-1, 1]) {
    const sz = p.wings * Math.max(0, 1 + sg * p.wingSweep * 0.85)   // reparto entre izquierda y derecha
    if (sz < 0.05) continue
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1)
      const x = p.partX + sg * lerp(0.06, p.wingSpread * Math.min(1.25, 0.6 + 0.4 * sz), t)
      const y = p.wingY - p.wingDrop * Math.pow(t, 1.3) + p.wingCurl * Math.pow(t, 4)
      let z = head.surfaceZ(x, y)
      if (!Number.isFinite(z)) z = 0.3
      const r = lerp(0.3, 0.1, Math.pow(t, 1.1)) * Math.min(1.3, sz)
      const g = new THREE.SphereGeometry(r, 12, 9)
      g.scale(1.4, 1, 1)
      out.push(paint(g, new THREE.Matrix4().makeTranslation(x, y, z + 0.2 + 0.08 * (1 - t)), base.clone().multiplyScalar(i % 2 ? p.shine * 1.14 : p.shine * 0.86)))
    }
  }
  return out
}

/** peluquería paramétrica: casco con línea de nacimiento, volumen y raya a medida + vuelos + melena opcional */
function custom(head, base, P) {
  const H = (f) =>
    f >= 0
      ? lerp(P.side, P.front, smoothstep(f, 0, 0.45)) - P.sideburn * Math.exp(-(((f - 0.27) / P.sideburnW) ** 2))
      : lerp(P.side, P.back, smoothstep(-f, 0, 0.7))
  const mod = (th, x, y, z, r, f) => {
    th += P.top * r * smoothstep(y, 0.1, 0.8) * lerp(1, smoothstep(f, -0.3, 0.5), P.topFront)
    if (P.part > 0) th -= 0.35 * P.part * Math.exp(-(((x - P.partX) / 0.045) ** 2)) * smoothstep(f, 0, 0.4)
    return th
  }
  const out = [shell(head, 'custom', base, { H, T: P.vol, mod })]
  if (P.length > 0.02) out.push(curtain(head, base, { yEnd: lerp(-0.7, -1.9, P.length), flare: P.flare, wave: P.wave, jitter: P.jitter }))
  if (P.wings > 0.04) out.push(...wings(head, base, P))
  return out
}

/** devuelve la lista de geometrías (con atributo `color`) de un corte de pelo */
export function makeHair(style, head, color, params) {
  if (style === 'none') return []
  const base = new THREE.Color(color)
  switch (style) {
    case 'mohawk':
      return [mohawk(head, base)]
    case 'long':
      return [shell(head, 'long', base), curtain(head, base)]
    case 'pony':
      return [shell(head, 'pony', base), ...ponytail(head, base)]
    case 'quiff':
      return [shell(head, 'quiff', base), ...lock(head, base)]
    case 'custom':
      return custom(head, base, { ...HAIR_PARAMS_DEFAULT, ...(params || {}) })
    case 'parted':
      return [shell(head, 'parted', base), ...wings(head, base)]
    case 'bob':
      return [shell(head, 'bob', base), curtain(head, base, { yEnd: -0.98, flare: 0.22, jitter: 0.35 })]
    case 'wavy':
      return [shell(head, 'wavy', base), curtain(head, base, { yEnd: -1.7, flare: 0.16, wave: 0.15 })]
    case 'longfringe':
      return [shell(head, 'longfringe', base), curtain(head, base)]
    case 'bun':
      return [shell(head, 'bun', base), ...bun(head, base)]
    case 'pigtails':
      return [shell(head, 'pigtails', base), ...pigtails(head, base)]
    case 'braid':
      return [shell(head, 'braid', base), ...braid(head, base)]
    default:
      return [shell(head, style, base)]
  }
}
