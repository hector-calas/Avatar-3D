import { range, bool, select } from './shared.js'
import { HULL_DEFAULTS } from '../hullGeometry.js'

// Tipos con curvas (spec: docs/derecha/mundo/formas_curvas_y_montaje.md §2). El Torno (F1) y el Casco (F2); vendrán el Tubo y el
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

const TUBE_AXES = { vertical: 'Vertical', adelante: 'Tumbado (hacia delante)', lateral: 'Tumbado (hacia un lado)' }
const HULL_AXES = { adelante: 'Horizontal, proa hacia delante', lateral: 'Horizontal, de lado', vertical: 'Vertical (de pie)' }
const r2 = (v) => Math.round(v * 100) / 100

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

  hull: {
    cat: 'vehicles', label: 'Casco',
    colors: { color: ['Casco', '#6b4a2b'], color2: ['Cubierta o interior', '#b98a55'] },
    params: {
      largo:    range('Largo', 4, 60, 0.5, 24),
      manga:    range('Manga (ancho)', 1, 20, 0.1, 7),
      puntal:   range('Alto (puntal)', 0.5, 12, 0.1, 4),
      proa:     range('Finura de la proa', 0, 1, 0.01, HULL_DEFAULTS.proa),
      popa:     range('Finura de la popa', 0, 1, 0.01, HULL_DEFAULTS.popa),
      quilla:   range('Fondo (0 plano, 1 en V)', 0, 1, 0.01, HULL_DEFAULTS.quilla),
      arrufo:   range('Arrufo (la borda sube en los extremos)', 0, 1, 0.01, HULL_DEFAULTS.arrufo),
      abertura: range('Abertura de los costados', -0.5, 0.5, 0.01, HULL_DEFAULTS.abertura),
      cubierta: bool('Cubierta (cerrado)', true),
      grosor:   range('Grosor de la borda', 0.1, 1, 0.05, HULL_DEFAULTS.grosor, { showIf: { cubierta: ['false'], simetrico: ['false'] } }),
      simetrico: bool('Simétrico arriba y abajo (fuselaje)', false),
      eje:      select('Orientación', Object.keys(HULL_AXES), HULL_AXES, 'adelante'),
    },
    // La forma se calcula en una caja unitaria (hullGeometry.js) y se escala a manga × puntal × largo: la misma malla vale para todos
    // los tamaños. Dos partes: el casco (color) y la cubierta o el interior (color2). La proa mira hacia delante del objeto (+z local).
    build: (p) => {
      const shape = { proa: p.proa, popa: p.popa, quilla: p.quilla, arrufo: p.arrufo, abertura: p.abertura, cubierta: p.cubierta, grosor: p.grosor, simetrico: p.simetrico }
      const key = [p.proa, p.popa, p.quilla, p.arrufo, p.abertura, p.cubierta ? 1 : 0, p.simetrico ? 1 : 0, p.cubierta ? 0 : p.grosor].map((v) => (typeof v === 'number' ? r2(v) : v)).join('|')
      const rot = p.eje === 'lateral' ? [0, Math.PI / 2, 0] : p.eje === 'vertical' ? [-Math.PI / 2, 0, 0] : undefined
      const base = { k: 'hull', h: shape, c: [0, p.eje === 'vertical' ? p.largo / 2 : p.puntal / 2, 0], s: [p.manga, p.puntal, p.largo], ...(rot ? { rot } : {}) }
      const parts = [{ ...base, which: 'shell', key: 'shell|' + key, r: 'color' }]
      if (!p.simetrico) parts.push({ ...base, which: 'deck', key: 'deck|' + key, r: 'color2' })
      return parts
    },
    // la cubierta es una superficie plana a media nave (la borda sube hacia los extremos, así que ahí queda algo hundida); abierto, simétrico o de pie: sin apoyo
    support: (p) => (p.cubierta && !p.simetrico && p.eje !== 'vertical'
      ? [{ shape: 'box', center: [0, 0], size: p.eje === 'lateral' ? [p.largo * 0.8, p.manga * 0.8] : [p.manga * 0.8, p.largo * 0.8], top: p.puntal * (1 - 0.3 * p.arrufo), use: 'stand' }]
      : []),
  },

  tube: {
    cat: 'structures', label: 'Tubo',
    colors: { color: ['Tubo', '#b8b2a4'] },
    params: {
      radio:    range('Radio', 0.05, 3, 0.05, 0.3),
      largo:    range('Largo de la trayectoria', 1, 40, 0.5, 8),
      arco:     range('Curvatura (0 recto, 360 anillo)', 0, 360, 1, 0, { showIf: { espiras: ['0'] } }),
      plano:    range('Dirección de la curva', 0, 360, 1, 0, { showIf: { espiras: ['0'] } }),
      espiras:  range('Vueltas de hélice (muelle)', 0, 6, 0.25, 0),
      afinado:  range('Radio final (relativo)', 0, 1, 0.01, 1),
      eje:      select('Orientación', Object.keys(TUBE_AXES), TUBE_AXES, 'vertical'),
    },
    // un círculo que recorre una trayectoria (tubería, bauprés, arco, anillo, muelle); la geometría se calcula en unidades reales (shapeGeometry.js)
    build: (p) => {
      const rot = p.eje === 'adelante' ? [Math.PI / 2, 0, 0] : p.eje === 'lateral' ? [0, 0, -Math.PI / 2] : undefined
      const c = p.eje === 'adelante' ? [0, p.radio, -p.largo / 2] : p.eje === 'lateral' ? [-p.largo / 2, p.radio, 0] : [0, 0, 0]
      return [{ k: 'tube', t: { radio: p.radio, largo: p.largo, arco: p.arco, plano: p.plano, espiras: p.espiras, afinado: p.afinado }, key: ['tube', p.radio, p.largo, p.arco, p.plano, p.espiras, p.afinado].join('|'), c, s: [1, 1, 1], r: 'color', ...(rot ? { rot } : {}) }]
    },
    support: () => [],   // es un detalle: no se pisa
  },

  pill: {
    cat: 'structures', label: 'Forma redondeada',
    colors: { color: ['Color', '#c9a0dc'] },
    params: {
      sx:       range('Ancho', 0.2, 20, 0.1, 3),
      sy:       range('Alto', 0.2, 20, 0.1, 2),
      sz:       range('Fondo', 0.2, 20, 0.1, 3),
      redondez: range('Redondez (0,2 casi caja · 1 esfera · 2 diamante)', 0.2, 2, 0.05, 1),
      brillo:   range('Brillo propio', 0, 2, 0.05, 0),
    },
    // un superelipsoide unitario escalado: cápsula, lenteja, caja de esquinas redondas, esfera o diamante
    build: (p) => [{ k: 'pill', n: p.redondez, key: 'pill|' + p.redondez, c: [0, p.sy / 2, 0], s: [p.sx, p.sy, p.sz], r: 'color', ...(p.brillo > 0 ? { g: p.brillo } : {}) }],
    // solo la forma casi cuadrada tiene cara de arriba plana
    support: (p) => (p.redondez <= 0.6 ? [{ shape: 'box', center: [0, 0], size: [p.sx * 0.6, p.sz * 0.6], top: p.sy, use: 'stand' }] : []),
  },
}
