// ─────────────────────────────────────────────────────────────────────────────
// Geometría del Casco (spec: docs/derecha/mundo/formas_curvas_y_montaje.md §2.3). Puro (sin three): devuelve posiciones e índices de
// triángulos y se puede probar con node. El casco se calcula en una caja unitaria: ancho (x) de −0,5 a 0,5, largo (z) de −0,5 (popa)
// a 0,5 (proa) y alto (y) de −0,5 a 0,5; SceneObjects.jsx lo escala a manga × puntal × largo, así que una sola malla sirve para todos
// los tamaños con la misma forma. Se sacan dos superficies, cada una con su color:
//   'shell'  el casco por fuera (más las tapas de proa y popa y, si va abierto, el canto de la borda y los extremos)
//   'deck'   la cubierta (casco cerrado) o el interior (casco abierto, como una canoa); vacío para los cascos simétricos
//
// Forma (h = { proa, popa, quilla, arrufo, abertura, cubierta, grosor, simetrico }):
//  · Anchura según el largo, t de 0 (popa) a 1 (proa): máxima en t = 0,45 y hacia cada extremo w = fin + (1 − fin)·(1 − u^e)^(1/e), con
//    u = distancia relativa al máximo, e = 4 − 3·finura (roma → afilada) y fin = 0,5·(1 − finura)^1,5 (la anchura que queda en la punta).
//  · Arrufo: la borda sube en los extremos (arrufo·0,3 más alta en proa y popa que a media nave). La quilla sube un poco hacia los extremos.
//  · Sección: 13 puntos de una borda a la otra pasando por la quilla; `quilla` 0 = fondo plano y 1 = en V; `abertura` abre (+) o cierra (−) los costados.
//  · Simétrico (fuselaje, torpedo): sección elíptica cerrada de 16 puntos, sin cubierta.
// ─────────────────────────────────────────────────────────────────────────────

const STATIONS = 16          // tramos a lo largo (17 secciones)
const HALF_V = [1, 0.85, 0.7, 0.5, 0.3, 0.12, 0]   // alturas relativas (de la borda a la quilla) de los puntos de la mitad de una sección
const RING = 16              // puntos de la sección elíptica del casco simétrico
const TM = 0.45              // dónde está la manga máxima (0 popa, 1 proa)

export const HULL_DEFAULTS = { proa: 0.7, popa: 0.35, quilla: 0.6, arrufo: 0.5, abertura: 0.15, cubierta: true, grosor: 0.3, simetrico: false }

/** Anchura relativa (0–1) en t. */
function widthAt(t, proa, popa) {
  const f = t < TM ? popa : proa, e = 4 - 3 * f
  const u = t < TM ? (TM - t) / TM : (t - TM) / (1 - TM)
  const fin = 0.5 * Math.pow(1 - f, 1.5)
  return fin + (1 - fin) * Math.pow(Math.max(0, 1 - Math.pow(u, e)), 1 / e)
}

const topAt = (t, arrufo) => 1 - arrufo * 0.3 * Math.sin(Math.PI * t)                 // altura de la borda (0–1)
const botAt = (t) => 0.22 * (1 - Math.pow(Math.sin(Math.PI * t), 0.7))                // altura de la quilla (0–1)

/** Sección en forma de U de la estación t: puntos [x, y] de la borda izquierda a la derecha pasando por la quilla. `inner`: la cara de dentro (borda con grosor). */
function uSection(t, h, inner) {
  const Wt = 0.5 * widthAt(t, h.proa, h.popa)
  const b = 0.85 * (1 - h.quilla)                                                  // semianchura del fondo (relativa)
  const shape = (v) => (b + (1 - b) * Math.sin((v * Math.PI) / 2)) * (1 + h.abertura * v)
  let norm = 0
  for (let k = 0; k <= 20; k++) norm = Math.max(norm, shape(k / 20))
  const kk = inner ? 0.08 + 0.22 * h.grosor : 0, fr = inner ? 0.04 + 0.12 * h.grosor : 0
  const yb = botAt(t) + fr, yt = topAt(t, h.arrufo)
  const at = (v) => [(Wt * shape(v) / norm) * (1 - kk), yb + (yt - yb) * v]
  const left = HALF_V.map((v) => { const [x, y] = at(v); return [-x, y] })
  const right = HALF_V.slice(0, -1).reverse().map((v) => { const [x, y] = at(v); return [x, y] })
  return left.concat(right)
}

/** Sección elíptica cerrada (casco simétrico). */
function ringSection(t, h) {
  const w = widthAt(t, h.proa, h.popa), Wt = 0.5 * w, Ht = 0.5 * (0.35 + 0.65 * w)
  return Array.from({ length: RING }, (_, k) => { const a = (2 * Math.PI * k) / RING; return [Wt * Math.sin(a), 0.5 + Ht * Math.cos(a)] })
}

/**
 * Malla de una superficie del casco: { pos: [x, y, z, …], idx: [i, j, k, …] } (triángulos con la cara visible hacia fuera).
 * `h` = parámetros de forma (HULL_DEFAULTS), `which` = 'shell' | 'deck'.
 */
export function hullMesh(h, which) {
  h = { ...HULL_DEFAULTS, ...h }
  const pos = [], idx = []
  const addV = (x, y, z) => { pos.push(x, y - 0.5, z); return pos.length / 3 - 1 }
  const P = (i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]
  // triángulo orientado para que su normal mire hacia `ref` (así no hay que acertar el sentido de cada cara a mano)
  const tri = (a, b, c, ref) => {
    const A = P(a), B = P(b), C = P(c)
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    if (n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0) idx.push(a, c, b); else idx.push(a, b, c)
  }
  const centroid = (ids) => { const s = [0, 0, 0]; for (const i of ids) { const p = P(i); s[0] += p[0]; s[1] += p[1] + 0.5; s[2] += p[2] } return s.map((x) => x / ids.length) }   // y sin el centrado
  /** Rejilla entre secciones consecutivas; `out(centro de la cara)` da hacia dónde debe mirar. */
  const grid = (rings, closed, out) => {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i], b = rings[i + 1], n = a.length
      for (let j = 0; j < (closed ? n : n - 1); j++) {
        const j2 = (j + 1) % n
        const c = centroid([a[j], a[j2], b[j], b[j2]]), ref = out(c, i)
        tri(a[j], a[j2], b[j], ref); tri(a[j2], b[j2], b[j], ref)
      }
    }
  }
  const zOf = (i) => i / STATIONS - 0.5
  const ts = Array.from({ length: STATIONS + 1 }, (_, i) => i / STATIONS)
  /** Anillo de vértices de una sección en la estación i. */
  const ringAt = (pts, i) => pts.map(([x, y]) => addV(x, y, zOf(i)))
  /** Tapa plana de un extremo con un abanico desde el centro (`close`: si cierra el polígono con el último lado). */
  const cap = (ids, sign) => {
    const c = centroid(ids), ci = addV(c[0], c[1], c[2])
    for (let j = 0; j < ids.length; j++) tri(ci, ids[j], ids[(j + 1) % ids.length], [0, 0, sign])
  }

  if (h.simetrico) {
    if (which !== 'shell') return { pos, idx }
    const rings = ts.map((t, i) => ringAt(ringSection(t, h), i))
    grid(rings, true, (c) => [c[0], c[1] - 0.5, 0])
    // al reordenar con `centroid` la y viene sin centrar: la sección va de 0 a 1 con el centro en 0,5
    cap(rings[0], -1); cap(rings[STATIONS], 1)
    return { pos, idx }
  }

  const outerRings = ts.map((t, i) => ringAt(uSection(t, h, false), i))
  const ymid = (i) => 0.5 * (botAt(ts[i]) + topAt(ts[i], h.arrufo))
  if (which === 'shell') {
    grid(outerRings, false, (c, i) => [c[0], c[1] - ymid(i), 0])
    if (h.cubierta) { cap(outerRings[0], -1); cap(outerRings[STATIONS], 1) }
    else {
      const innerRings = ts.map((t, i) => ringAt(uSection(t, h, true), i))
      // el canto de la borda (entre el borde de fuera y el de dentro) a cada lado, y los extremos entre las dos paredes
      for (let i = 0; i < STATIONS; i++) {
        for (const side of [0, outerRings[0].length - 1]) {
          tri(outerRings[i][side], outerRings[i + 1][side], innerRings[i][side], [0, 1, 0])
          tri(outerRings[i + 1][side], innerRings[i + 1][side], innerRings[i][side], [0, 1, 0])
        }
      }
      for (const [i, sign] of [[0, -1], [STATIONS, 1]]) {
        for (let j = 0; j < outerRings[i].length - 1; j++) {
          tri(outerRings[i][j], outerRings[i][j + 1], innerRings[i][j], [0, 0, sign])
          tri(outerRings[i][j + 1], innerRings[i][j + 1], innerRings[i][j], [0, 0, sign])
        }
      }
    }
    return { pos, idx }
  }
  // which === 'deck'
  if (h.cubierta) {
    // la cubierta: una banda entre las dos bordas de cada sección (mira hacia arriba)
    const L = [], R = []
    ts.forEach((t, i) => { const pts = uSection(t, h, false), a = pts[0], b = pts[pts.length - 1]; L.push(addV(a[0], a[1], zOf(i))); R.push(addV(b[0], b[1], zOf(i))) })
    for (let i = 0; i < STATIONS; i++) { tri(L[i], L[i + 1], R[i], [0, 1, 0]); tri(R[i], L[i + 1], R[i + 1], [0, 1, 0]) }
  } else {
    // el interior de la canoa: la cara de dentro de la sección, mirando hacia el eje
    const innerRings = ts.map((t, i) => ringAt(uSection(t, h, true), i))
    grid(innerRings, false, (c, i) => [-c[0], ymid(i) - c[1], 0])
  }
  return { pos, idx }
}
