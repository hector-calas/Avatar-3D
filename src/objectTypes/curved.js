import { range, select } from './shared.js'

// Tipos con curvas (spec: docs/derecha/mundo/formas_curvas_y_montaje.md §2). De momento el Torno (F1); vendrán el Casco, el Tubo y el
// Redondeado. Cada tipo sigue el formato del catálogo (`cat`, `label`, `colors`, `params`, `build`, `support`); la geometría de revolución
// la dibuja SceneObjects.jsx con la pieza primitiva `lathe`, que lleva un perfil ya calculado y se cachea por su clave.
// Este módulo es puro (sin three): se puede probar con node.

/**
 * Perfiles del torno: puntos [altura, radio] con la altura de 0 (base) a 1 (cabeza) y el radio relativo al máximo (1 = todo el diámetro).
 * `smooth`: se interpola con una curva (Catmull-Rom); si no, los puntos se unen con rectas (los que tienen aristas: el cohete).
 */
export const LATHE_PROFILES = {
  cohete:  { label: 'Cohete', smooth: false, pts: [[0, 1], [0.80, 1], [0.84, 0.97], [0.88, 0.88], [0.92, 0.72], [0.96, 0.45], [0.99, 0.18], [1, 0]] },
  cupula:  { label: 'Cúpula', smooth: false, pts: [[0, 1], [0.2, 0.98], [0.4, 0.917], [0.6, 0.8], [0.75, 0.66], [0.88, 0.475], [0.96, 0.28], [1, 0]] },
  jarron:  { label: 'Jarrón', smooth: true, pts: [[0, 0.55], [0.15, 0.85], [0.4, 1], [0.65, 0.7], [0.8, 0.4], [0.88, 0.38], [1, 0.5]] },
  campana: { label: 'Campana', smooth: true, pts: [[0, 1], [0.2, 0.82], [0.45, 0.6], [0.7, 0.42], [0.9, 0.3], [1, 0.12]] },
  huso:    { label: 'Huso', smooth: true, pts: [[0, 0], [0.3, 0.7], [0.5, 1], [0.7, 0.7], [1, 0]] },
  copa:    { label: 'Copa', smooth: true, pts: [[0, 0.55], [0.06, 0.5], [0.12, 0.15], [0.45, 0.12], [0.55, 0.4], [0.7, 0.9], [0.9, 1], [1, 1]] },
}
export const LATHE_CUSTOM = 'personalizado'
const LATHE_DEFAULT_R = [0.6, 1, 0.85, 0.6, 0.35, 0.15]   // los radios de `personalizado` (alturas 0, 0,2 … 1)
const AXES = { vertical: 'Vertical', adelante: 'Tumbado (hacia delante)', lateral: 'Tumbado (hacia un lado)' }

/** Curva suave por los puntos `pts` ([h, r]): Catmull-Rom con `per` muestras por tramo; el radio nunca baja de 0. */
function smoothPts(pts, per = 6) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), Math.max(0, f(p0[1], p1[1], p2[1], p3[1]))])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

/**
 * El perfil que dibuja un torno con los parámetros `p`: { pts: [[h, r], …] de abajo arriba, ya cerrado con tapas planas (empieza y
 * acaba en r = 0), key: clave para la caché de geometrías }.
 */
export function latheProfile(p) {
  let base, smooth
  if (p.perfil === LATHE_CUSTOM) { base = [0, 0.2, 0.4, 0.6, 0.8, 1].map((h, i) => [h, p['r' + i] ?? LATHE_DEFAULT_R[i]]); smooth = true }
  else { const pr = LATHE_PROFILES[p.perfil] ?? LATHE_PROFILES.cohete; base = pr.pts; smooth = pr.smooth }
  const pts = (smooth ? smoothPts(base) : base.map((q) => [...q])).map(([h, r]) => [Math.min(1, Math.max(0, h)), Math.min(1, Math.max(0, r))])
  if (pts[0][1] > 0) pts.unshift([0, 0])                       // tapa de abajo
  if (pts[pts.length - 1][1] > 0) pts.push([1, 0])             // tapa de arriba
  return { pts, key: pts.map(([h, r]) => h.toFixed(3) + ',' + r.toFixed(3)).join(';') }
}

const radius = (name, i) => range(`Radio ${i + 1} (${[0, 20, 40, 60, 80, 100][i]} % de la altura)`, 0, 1, 0.01, LATHE_DEFAULT_R[i], { showIf: { perfil: [LATHE_CUSTOM] } })

export const CURVED = {
  lathe: {
    cat: 'structures', label: 'Torno',
    colors: { color: ['Cuerpo', '#e9e9ee'] },
    params: {
      perfil: select('Perfil', [...Object.keys(LATHE_PROFILES), LATHE_CUSTOM], { ...Object.fromEntries(Object.entries(LATHE_PROFILES).map(([k, v]) => [k, v.label])), [LATHE_CUSTOM]: 'Personalizado' }, 'cohete'),
      diam:   range('Diámetro', 0.5, 20, 0.1, 3),
      alto:   range('Largo', 0.5, 40, 0.1, 8),
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => ['r' + i, radius('r', i)])),
      facetas: range('Facetas', 8, 48, 1, 32),
      brillo: range('Brillo propio', 0, 2, 0.05, 0),
      eje:    select('Eje', Object.keys(AXES), AXES, 'vertical'),
    },
    // una pieza de revolución: el perfil gira alrededor del eje (vertical, o tumbado con `rot`, que sí existe en las partes)
    build: (p) => {
      const { pts, key } = latheProfile(p)
      const horiz = p.eje !== 'vertical'
      return [{
        k: 'lathe', pts, key: key + '|' + p.facetas, seg: p.facetas,
        c: [0, horiz ? p.diam / 2 : p.alto / 2, 0], s: [p.diam, p.alto, p.diam], r: 'color',
        ...(p.brillo > 0 ? { g: p.brillo } : {}),
        ...(p.eje === 'adelante' ? { rot: [Math.PI / 2, 0, 0] } : p.eje === 'lateral' ? { rot: [0, 0, Math.PI / 2] } : {}),
      }]
    },
    // se pisa la cabeza si es ancha (un círculo a la altura del torno); la ojiva o la cúpula acaban en punta y no dan apoyo; tumbado, tampoco
    support: (p) => {
      if (p.eje !== 'vertical') return []
      const { pts } = latheProfile(p), head = pts[pts.length - 2]   // el último punto es la tapa (r = 0)
      const rTop = head && head[0] > 0.99 ? head[1] : 0
      return rTop * p.diam >= 0.6 ? [{ shape: 'cyl', center: [0, 0], size: [rTop * p.diam, rTop * p.diam], top: p.alto, use: 'stand' }] : []
    },
  },
}
