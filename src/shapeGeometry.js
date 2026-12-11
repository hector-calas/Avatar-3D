// ─────────────────────────────────────────────────────────────────────────────
// Geometrías de las formas curvas que no son el torno ni el casco (spec: docs/derecha/mundo/formas_curvas_y_montaje.md §2.4–2.6). Puro
// (sin three): cada función devuelve { pos: [x, y, z, …], idx: [i, j, k, …] } y se puede probar con node.
//   tubeMesh(t)      un tubo que sigue una trayectoria (recta, arco o hélice), con tapas
//   pillMesh(n)      superelipsoide unitario (diámetro 1): n 0,2 casi caja · 1 esfera · 2 diamante
//   deformMesh(...)  un bloque (caja, cilindro o cono) subdividido y deformado: afinado, doblado y torsión
// Los triángulos se orientan solos hacia fuera (`tri` mira hacia dónde debe apuntar la normal), como en hullGeometry.js.
// ─────────────────────────────────────────────────────────────────────────────

function builder() {
  const pos = [], idx = []
  const addV = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1 }
  const P = (i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]
  /** Triángulo orientado para que su normal mire hacia `ref`. */
  const tri = (a, b, c, ref) => {
    const A = P(a), B = P(b), C = P(c)
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    if (n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0) idx.push(a, c, b); else idx.push(a, b, c)
  }
  const mean = (ids) => { const s = [0, 0, 0]; for (const i of ids) { const p = P(i); s[0] += p[0]; s[1] += p[1]; s[2] += p[2] } return s.map((x) => x / ids.length) }
  return { pos, idx, addV, P, tri, mean }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

// ── Tubo ─────────────────────────────────────────────────────────────────────
const TUBE_SIDES = 12

/** Puntos de la trayectoria del tubo: parte del origen hacia +y. `espiras` > 0: hélice; si no, `arco` grados en el plano `plano`. */
export function tubePath({ largo, arco, plano, espiras, radio }) {
  const pts = []
  if (espiras > 0) {
    const n = Math.min(160, Math.max(24, Math.round(24 * espiras))), pitch = largo / espiras, rh = Math.max(radio * 2, pitch * 0.5)
    for (let i = 0; i <= n; i++) { const s = i / n, a = 2 * Math.PI * espiras * s; pts.push([rh * (Math.cos(a) - 1), largo * s, rh * Math.sin(a)]) }
  } else if (arco > 0.5) {
    const th = (arco * Math.PI) / 180, rho = largo / th, ph = (plano * Math.PI) / 180, n = Math.min(96, Math.max(12, Math.round(arco / 6)))
    for (let i = 0; i <= n; i++) {
      const a = (th * i) / n, lat = rho * (1 - Math.cos(a))
      pts.push([lat * Math.cos(ph), rho * Math.sin(a), lat * Math.sin(ph)])
    }
  } else for (let i = 0; i <= 8; i++) pts.push([0, (largo * i) / 8, 0])
  return pts
}

/** Malla del tubo: un círculo de radio `radio` (que acaba en `radio·afinado`) recorriendo la trayectoria, con tapa en cada extremo. */
export function tubeMesh(t) {
  const b = builder(), path = tubePath(t), n = path.length
  const T = path.map((_, i) => norm(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])))
  // el marco (normal y binormal) se arrastra a lo largo del camino para que el tubo no se retuerza
  let N = Math.abs(T[0][1]) < 0.9 ? norm(cross(T[0], [0, 1, 0])) : norm(cross(T[0], [1, 0, 0]))
  const rings = [], loop = !(t.espiras > 0) && t.arco >= 359.5   // un anillo completo: el último círculo es el primero (sin tapas ni costura)
  for (let i = 0; i < n; i++) {
    if (loop && i === n - 1) { rings.push(rings[0]); continue }
    if (i > 0) { const d = dot(N, T[i]); N = norm([N[0] - d * T[i][0], N[1] - d * T[i][1], N[2] - d * T[i][2]]) }
    const B = cross(T[i], N), r = t.radio * (1 - (1 - t.afinado) * (i / (n - 1)))
    const ring = []
    for (let k = 0; k < TUBE_SIDES; k++) {
      const a = (2 * Math.PI * k) / TUBE_SIDES, c = Math.cos(a) * r, s = Math.sin(a) * r
      ring.push(b.addV(path[i][0] + c * N[0] + s * B[0], path[i][1] + c * N[1] + s * B[1], path[i][2] + c * N[2] + s * B[2]))
    }
    rings.push(ring)
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < TUBE_SIDES; k++) {
      const k2 = (k + 1) % TUBE_SIDES, q = [rings[i][k], rings[i][k2], rings[i + 1][k], rings[i + 1][k2]]
      const ref = sub(b.mean(q), [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2, (path[i][2] + path[i + 1][2]) / 2])
      b.tri(q[0], q[1], q[2], ref); b.tri(q[1], q[3], q[2], ref)
    }
  }
  // tapas: un abanico desde el centro de cada extremo (vértices propios para que el borde sea vivo)
  if (!loop) for (const [i, sign] of [[0, -1], [n - 1, 1]]) {
    const ids = rings[i].map((v) => { const p = b.P(v); return b.addV(p[0], p[1], p[2]) }), c = b.addV(path[i][0], path[i][1], path[i][2])
    for (let k = 0; k < TUBE_SIDES; k++) b.tri(c, ids[k], ids[(k + 1) % TUBE_SIDES], [T[i][0] * sign, T[i][1] * sign, T[i][2] * sign])
  }
  return { pos: b.pos, idx: b.idx }
}

// ── Superelipsoide ───────────────────────────────────────────────────────────
const sp = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e)

/** Superelipsoide unitario (cabe en un cubo de lado 1, centrado): exponente `n` (0,2 casi caja · 1 esfera · 2 diamante). */
export function pillMesh(n, lat = 20, lon = 32) {
  const b = builder(), rows = []
  for (let i = 0; i <= lat; i++) {
    const th = -Math.PI / 2 + (Math.PI * i) / lat, row = []
    const polar = i === 0 || i === lat
    for (let k = 0; k < (polar ? 1 : lon); k++) {
      const ph = (2 * Math.PI * k) / lon
      row.push(b.addV(0.5 * sp(Math.cos(th), n) * sp(Math.cos(ph), n), 0.5 * sp(Math.sin(th), n), 0.5 * sp(Math.cos(th), n) * sp(Math.sin(ph), n)))
    }
    rows.push(row)
  }
  const at = (row, k) => row[row.length === 1 ? 0 : k % lon]
  for (let i = 0; i < lat; i++) {
    for (let k = 0; k < lon; k++) {
      const a = at(rows[i], k), a2 = at(rows[i], k + 1), c = at(rows[i + 1], k), c2 = at(rows[i + 1], k + 1)
      const ref = b.mean([a, a2, c, c2])
      if (a !== a2) b.tri(a, a2, c, ref)
      if (c !== c2) b.tri(a2, c2, c, ref)
    }
  }
  return { pos: b.pos, idx: b.idx }
}

// ── Bloque deformado ─────────────────────────────────────────────────────────
const DEFORM_RINGS = 10, DEFORM_SIDES = 24, DEFORM_GRID = 6

/**
 * Bloque deformado, en unidades reales (ya no se escala): `shape` caja, cilindro o cono de tamaño sx × sy × sz con la base en y = −sy/2…
 * centrado en el origen (como las demás geometrías). `taper`: escala de la cara de arriba; `bend`: dobla hacia +x (0,6·sy·bend arriba);
 * `twist`: grados de torsión entre la base y la cara de arriba. Con taper 1, bend 0 y twist 0 sale la forma sin deformar.
 */
export function deformMesh(shape, sx, sy, sz, taper, bend, twist) {
  const b = builder()
  const grid = (origin, du, dv, nu, nv, ref) => {   // rejilla plana de (nu+1)×(nv+1) vértices, orientada hacia `ref`
    const ids = []
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) ids.push(b.addV(origin[0] + du[0] * (i / nu) + dv[0] * (j / nv), origin[1] + du[1] * (i / nu) + dv[1] * (j / nv), origin[2] + du[2] * (i / nu) + dv[2] * (j / nv)))
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = ids[j * (nu + 1) + i], c = ids[j * (nu + 1) + i + 1], d = ids[(j + 1) * (nu + 1) + i], e = ids[(j + 1) * (nu + 1) + i + 1]
      b.tri(a, c, d, ref); b.tri(c, e, d, ref)
    }
  }
  const hx = sx / 2, hy = sy / 2, hz = sz / 2
  if (shape === 'box') {
    const G = DEFORM_GRID, Gy = DEFORM_RINGS
    grid([-hx, -hy, hz], [sx, 0, 0], [0, sy, 0], G, Gy, [0, 0, 1])      // delante
    grid([-hx, -hy, -hz], [sx, 0, 0], [0, sy, 0], G, Gy, [0, 0, -1])    // detrás
    grid([-hx, -hy, -hz], [0, 0, sz], [0, sy, 0], G, Gy, [-1, 0, 0])    // izquierda
    grid([hx, -hy, -hz], [0, 0, sz], [0, sy, 0], G, Gy, [1, 0, 0])      // derecha
    grid([-hx, hy, -hz], [sx, 0, 0], [0, 0, sz], G, G, [0, 1, 0])       // arriba
    grid([-hx, -hy, -hz], [sx, 0, 0], [0, 0, sz], G, G, [0, -1, 0])     // abajo
  } else {
    const top = shape === 'cone' ? 0 : 1
    const ring = (y, r) => Array.from({ length: DEFORM_SIDES }, (_, k) => { const a = (2 * Math.PI * k) / DEFORM_SIDES; return b.addV(hx * r * Math.cos(a), y, hz * r * Math.sin(a)) })
    const rings = Array.from({ length: DEFORM_RINGS + 1 }, (_, i) => ring(-hy + (sy * i) / DEFORM_RINGS, 1 + (top - 1) * (i / DEFORM_RINGS)))
    for (let i = 0; i < DEFORM_RINGS; i++) for (let k = 0; k < DEFORM_SIDES; k++) {
      const k2 = (k + 1) % DEFORM_SIDES, q = [rings[i][k], rings[i][k2], rings[i + 1][k], rings[i + 1][k2]], c = b.mean(q)
      const ref = [c[0], 0, c[2]]
      b.tri(q[0], q[1], q[2], ref); if (!(top === 0 && i === DEFORM_RINGS - 1)) b.tri(q[1], q[3], q[2], ref)
    }
    const capRing = (y, r, sign) => {
      const ids = Array.from({ length: DEFORM_SIDES }, (_, k) => { const a = (2 * Math.PI * k) / DEFORM_SIDES; return b.addV(hx * r * Math.cos(a), y, hz * r * Math.sin(a)) }), c = b.addV(0, y, 0)
      for (let k = 0; k < DEFORM_SIDES; k++) b.tri(c, ids[k], ids[(k + 1) % DEFORM_SIDES], [0, sign, 0])
    }
    capRing(-hy, 1, -1); if (top > 0) capRing(hy, top, 1)
  }
  // la deformación se aplica al final, con la orientación ya decidida sobre la forma sin deformar
  const tw = (twist * Math.PI) / 180
  for (let i = 0; i < b.pos.length; i += 3) {
    const v = (b.pos[i + 1] + hy) / sy, k = 1 + (taper - 1) * v
    let x = b.pos[i] * k, z = b.pos[i + 2] * k
    const a = tw * v, ca = Math.cos(a), sa = Math.sin(a)
    const rx = x * ca - z * sa, rz = x * sa + z * ca
    b.pos[i] = rx + bend * 0.6 * sy * v * v; b.pos[i + 2] = rz
  }
  return { pos: b.pos, idx: b.idx }
}
