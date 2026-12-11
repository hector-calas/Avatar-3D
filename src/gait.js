// ─────────────────────────────────────────────────────────────────────────────
// Motor del caminar y del correr (procedimiento): un ciclo con FASE continua, no una lista de posturas.
// Cada articulación toma su valor de una curva periódica de la fase (0–1 por ciclo completo, que son dos
// pasos). Las curvas de CAMINAR salen de las 8 posturas de «Camina» (`Postura y posicion/Camina*.json`), una cada 1/8 de
// ciclo, unidas con una spline periódica (Catmull-Rom): sin saltos entre posturas ni amplitud recortada por el
// suavizado, y cualquier velocidad se logra solo avanzando la fase más deprisa. Las de CORRER están hechas a mano con el
// mismo formato (y probadas con la cinemática plana de la pierna, ver docs/derecha/produccion/acciones.md).
// Módulo puro (sin React): lo usa Body2.jsx. Spec en docs/derecha/produccion/acciones.md.
//
// Convención de los ángulos (la de Body2.jsx): cadera.x negativo = pierna hacia delante; rodilla.x positivo =
// flexión; hombro.x negativo = brazo hacia delante; codo.x negativo = flexión. Ángulos en radianes.
// La pierna derecha sigue la curva en la fase φ, y la izquierda en φ + ½ (y lo mismo en los brazos).
// ─────────────────────────────────────────────────────────────────────────────

const D2R = Math.PI / 180

/** Ajustes del estilo de marcha (multiplicadores y valores de partida). Los estilos con nombre llegarán en la fase 6. */
export const GAIT_DEFAULT = {
  legSwing: 1,      // amplitud del paso de la cadera
  kneeLift: 1,      // cuánto se flexiona la rodilla al pasar la pierna
  armSwing: 1,      // amplitud del balanceo de los brazos
  elbowBase: 18,    // flexión de reposo del codo (°)
  elbowSwing: 0.5,  // cuánto más se flexiona el codo cuanto más adelante va el brazo (° por ° de brazo)
  footLevel: 0.8,   // cuánto compensa el tobillo para mantener el pie casi plano (0 = sin compensar, 1 = plano)
  twist: 4,         // contragiro del tronco respecto a la pelvis (°, + = hacia la derecha cuando la pierna derecha va delante)
  lean: 0,          // inclinación del tronco hacia delante (°)
}

/**
 * Los modos de marcha. Cada uno lleva las posturas clave de la pierna y el brazo DERECHOS en un ciclo (8 muestras, φ = i/8, en
 * grados), la cadencia, el apoyo y el estilo:
 *  - `rate`: radianes de fase por segundo a velocidad 1 (caminar 5,5 → ciclo de 1,14 s; correr 9 → 0,70 s).
 *  - `touchdown`: fase (de la pierna) en que el pie delantero llega al suelo; el apoyo empieza un poco después (`stanceFrom`)
 *    y acaba en `stanceTo` (del ciclo siguiente: ahí se mide el largo del paso); `release` es donde su peso baja a la mitad
 *    (el pie se suelta) y `rise` y `fall` son lo que dura el borde suave de cada extremo.
 *  - `hop`: altura del salto (unidades) en el vuelo, cuando ningún pie toca el suelo (solo al correr).
 *
 * CAMINAR: salen de `Camina_1..8.json` con un ajuste en las claves de apoyo (cadera 0–3 y rodilla 0–2; el resto es idéntico): en
 * las posturas originales el pie delantero aterrizaba en φ ≈ 0,85 y seguía AVANZANDO respecto al cuerpo (0,5 u) antes de empezar
 * a retroceder, lo que hace imposible fijarlo al suelo mientras el cuerpo avanza. Con estos valores aterriza en φ ≈ 0,92 y
 * retrocede desde ese instante. Originales: legFwd [25, 15, 0, −15, …], knee [−5, −25, −8, −10, …].
 * CORRER: zancada larga (cadera +30°/−26°), rodilla que se flexiona al apoyar y se recoge casi hasta el glúteo al pasar la
 * pierna (−115°), brazos a ~85° de codo y balanceo grande, tronco inclinado, y un vuelo entre apoyos.
 */
export const GAITS = {
  walk: {
    keys: {
      legFwd: [16, 14, 0, -10, -20, -15, 15, 25],        // pierna adelante (+) o atrás (−)
      knee: [-5, -28, -14, -10, -15, -45, -65, -20],     // rodilla (negativo = flexionada)
      armFwd: [-15, -8, 0, 10, 20, 12, 0, -10],          // brazo adelante (+) o atrás (−)
    },
    rate: 5.5, touchdown: 0.915, stanceTo: 0.52, release: 0.5, rise: 0.025, fall: 0.06, hop: 0,
    style: GAIT_DEFAULT,
  },
  run: {
    keys: {
      legFwd: [30, 12, -8, -26, -22, 10, 46, 44],
      knee: [-30, -55, -35, -15, -85, -115, -100, -60],
      armFwd: [-36, -20, 8, 32, 42, 28, -2, -28],
    },
    rate: 9, touchdown: 0.96, stanceTo: 0.34, release: 0.34, rise: 0.02, fall: 0.04, hop: 0.12,
    style: { ...GAIT_DEFAULT, elbowBase: 85, elbowSwing: 0.25, footLevel: 0.7, twist: 10, lean: 9 },
  },
}
for (const g of Object.values(GAITS)) {
  g.stanceFrom = g.touchdown + 0.012
  g.stanceCycles = 1 + g.stanceTo - g.stanceFrom   // duración del apoyo, en ciclos (caminar ≈ 0,6: más que medio por el doble apoyo; correr ≈ 0,4)
}

/** Segundos que tarda la marcha en mezclarse con la postura al empezar o parar. */
export const GAIT_BLEND_S = 0.4

/**
 * Cuánto apoya una pierna en el suelo según SU fase (0–1; la derecha, φ; la izquierda, φ + ½): 0 en el balanceo y 1 en el apoyo,
 * con bordes suaves. Caminar: del aterrizaje (φ ≈ 0,92) hasta poco después del despegue (φ ≈ 0,5–0,56 del ciclo siguiente),
 * casi un 60 % del ciclo con doble apoyo de ~10 % en los extremos. Correr: ~40 % del ciclo y vuelo entre apoyos.
 */
export function stanceWeight(psi, g = GAITS.walk) {
  const u = (((psi - g.touchdown) % 1) + 1) % 1               // 0 en el aterrizaje
  const ss = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
  return ss(u / g.rise) * (1 - ss((u - (1 + g.release - g.touchdown)) / g.fall))
}

/**
 * Altura del salto (unidades) en la fase `phase` del ciclo: 0 en el apoyo y un arco (seno) entre el despegue de un pie y el
 * aterrizaje del otro. Al caminar es siempre 0 (siempre hay un pie apoyado).
 */
export function hopAt(phase, g = GAITS.run) {
  if (!g.hop) return 0
  const flight = ((((g.stanceFrom - 0.5) - g.stanceTo) % 1) + 1) % 1   // del despegue de un pie al aterrizaje del otro (en ciclos)
  if (flight < 0.01 || flight > 0.4) return 0
  const u = ((((phase - g.stanceTo) % 0.5) + 0.5) % 0.5) / flight
  return u < 1 ? g.hop * Math.sin(Math.PI * u) : 0
}

/** Spline periódica de Catmull-Rom por los N valores `v` (φ = i/N), evaluada en la fase `phase` (0–1, cualquier real). */
export function periodic(v, phase) {
  const n = v.length
  const u = (((phase % 1) + 1) % 1) * n
  const i = Math.floor(u), t = u - i
  const p0 = v[(i - 1 + n) % n], p1 = v[i % n], p2 = v[(i + 1) % n], p3 = v[(i + 2) % n]
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)
}

/** Una pierna y el brazo del mismo lado en la fase `phase`: { hip, knee, foot, shoulder, elbow } en radianes. */
function side(phase, G) {
  const g = G.style, K = G.keys
  const lf = periodic(K.legFwd, phase) * g.legSwing
  const k = periodic(K.knee, phase)
  const af = periodic(K.armFwd, phase) * g.armSwing
  const hip = -lf * D2R
  const knee = Math.max(0, -k * g.kneeLift * D2R)          // la rodilla solo se dobla hacia atrás
  return {
    hip, knee,
    foot: -(hip + knee) * g.footLevel,                      // el tobillo compensa lo que se inclinan muslo y pierna
    shoulder: -af * D2R,
    elbow: -(g.elbowBase + g.elbowSwing * af) * D2R,
  }
}

function gaitOne(phase, G) {
  const R = side(phase, G), L = side(phase + 0.5, G)
  const armR = periodic(G.keys.armFwd, phase)               // el brazo R va atrás (negativo) cuando la pierna R va delante
  const amp = Math.max(...G.keys.armFwd.map(Math.abs)) || 20
  return { R, L, twist: G.style.twist * D2R * (-armR / amp), lean: G.style.lean * D2R }
}

const mixSide = (a, b, t) => ({ hip: a.hip + (b.hip - a.hip) * t, knee: a.knee + (b.knee - a.knee) * t, foot: a.foot + (b.foot - a.foot) * t, shoulder: a.shoulder + (b.shoulder - a.shoulder) * t, elbow: a.elbow + (b.elbow - a.elbow) * t })

/**
 * Valores de la marcha en la fase `phase` (0–1): { R, L, twist, lean }. R y L son { hip, knee, foot, shoulder, elbow };
 * `twist` es el giro del tronco (rad, + hacia R): contrario al de la pelvis, en fase con el brazo que va atrás; `lean`, su
 * inclinación hacia delante. `run` (0–1) mezcla caminar (0) y correr (1) para cambiar de una a otra sin saltos.
 */
export function gaitAt(phase, run = 0) {
  if (run <= 0) return gaitOne(phase, GAITS.walk)
  if (run >= 1) return gaitOne(phase, GAITS.run)
  const a = gaitOne(phase, GAITS.walk), b = gaitOne(phase, GAITS.run)
  return { R: mixSide(a.R, b.R, run), L: mixSide(a.L, b.L, run), twist: a.twist + (b.twist - a.twist) * run, lean: a.lean + (b.lean - a.lean) * run }
}

const _stanceCache = new Map()
/**
 * Lo que retrocede el punto de apoyo del pie, en el cuerpo, durante un apoyo (del aterrizaje al despegue): es el largo del paso.
 * Se calcula con la cinemática plana de la pierna (muslo `TH`, pierna `SH`) y la suela (`solePts`: [y, z] en unidades de `shR2`),
 * con el mismo punto de apoyo que usa Body2.jsx (media de los puntos de la suela ponderada por lo cerca que están del suelo).
 * Sirve para dar al cuerpo una velocidad CONSTANTE: v = recorrido / duración del apoyo (no / medio ciclo: el apoyo dura
 * `stanceCycles`: ≈ 0,6 ciclos al caminar, ≈ 0,4 al correr); la IK de los pies plantados se ocupa de que cada pie se quede
 * quieto aunque su movimiento real en el cuerpo no sea uniforme.
 */
export function stanceTravel(TH, SH, solePts, shR2, G = GAITS.walk) {
  const g = G.style
  const key = [TH, SH, shR2, G.rate, G.touchdown, G.stanceTo].join('|')
  if (_stanceCache.has(key)) return _stanceCache.get(key)
  const contactZ = (ph) => {
    const hip = -periodic(G.keys.legFwd, ph) * g.legSwing * D2R
    const k = Math.max(0, -periodic(G.keys.knee, ph) * g.kneeLift * D2R)
    const psi = (hip + k) * (1 - g.footLevel)            // inclinación absoluta del pie
    const ay = -TH * Math.cos(hip) - SH * Math.cos(hip + k), az = -TH * Math.sin(hip) - SH * Math.sin(hip + k)
    const pts = solePts.map(([py, pz]) => {
      const yl = py * shR2, zl = pz * shR2
      return [ay + yl * Math.cos(psi) - zl * Math.sin(psi), az + yl * Math.sin(psi) + zl * Math.cos(psi)]
    })
    const ym = Math.min(...pts.map((q) => q[0]))
    let sw = 0, z = 0
    for (const [y, zz] of pts) { const w = Math.exp(-(y - ym) / 0.08); sw += w; z += w * zz }
    return z / sw
  }
  const d = contactZ(G.stanceFrom) - contactZ(G.stanceTo)   // del aterrizaje al despegue
  _stanceCache.set(key, d)
  return d
}

// ─────────────────────────────────────────────────────────────────────────────
// Salto (acción de un solo disparo): agacharse, impulso, vuelo en arco y amortiguación. Se mezcla sobre lo que haga el cuerpo
// (quieto, caminando o corriendo) con el peso `w`; en el vuelo, el avatar se eleva en parábola sobre el anclaje al suelo.
// ─────────────────────────────────────────────────────────────────────────────

/** Alturas y tiempos del salto (s). El vuelo dura FLIGHT_S: con g ≈ 36 u/s² (un humano de 6,4 u de alto), 1,8 u de altura son 0,63 s. */
export const JUMP = { height: 1.8, crouchS: 0.22, flightS: 0.62, landS: 0.30, startMovingS: 0.12 }
JUMP.total = JUMP.crouchS + JUMP.flightS + JUMP.landS

// [t, cadera, rodilla, hombro, codo, inclinación del tronco, peso] (radianes; mismas convenciones que la marcha; hombro −2,6 = brazos arriba)
const JUMP_KEYS = [
  [0,                                   0,     0,    0,    0,    0,    0],
  [JUMP.crouchS,                       -0.9,   1.6,  0.9, -0.3,  0.35, 1],   // agachado, brazos atrás
  [JUMP.crouchS + 0.12,                -0.05,  0.1, -2.6, -0.2,  0,    1],   // impulso: piernas estiradas, brazos arriba
  [JUMP.crouchS + JUMP.flightS * 0.5,  -0.55,  0.9, -2.4, -0.3,  0.1,  1],   // cima: rodillas recogidas
  [JUMP.crouchS + JUMP.flightS,        -0.2,   0.25, -0.8, -0.2, 0.1,  1],   // listo para caer
  [JUMP.crouchS + JUMP.flightS + 0.1,  -0.8,   1.4,  0.3, -0.3,  0.3,  1],   // amortigua
  [JUMP.total,                          0,     0,    0,    0,    0,    0],
]

/** Andar sigiloso (gait = 'sneak'): flexión extra de cadera, rodilla y tronco (rad) sobre la marcha de caminar; Stage.jsx lo ralentiza. */
export const SNEAK_HIP = 0.5, SNEAK_KNEE = 0.95, SNEAK_LEAN = 0.3

/** Trote: no tiene claves propias, es una mezcla de caminar y correr (`runW` de Body2.jsx apunta a este valor con gait = 'jog'). */
export const JOG_RUNW = 0.6

/** Pose del salto en el instante `t` (s desde el inicio): { hip, knee, shoulder, elbow, bend, w, h } (h: altura del arco, u). */
export function jumpAt(t) {
  const K = JUMP_KEYS
  let i = 0
  while (i < K.length - 2 && t > K[i + 1][0]) i++
  const a = K[i], b = K[i + 1]
  const u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), e = u * u * (3 - 2 * u)
  const m = (j) => a[j] + (b[j] - a[j]) * e
  const f = (t - JUMP.crouchS) / JUMP.flightS
  return { hip: m(1), knee: m(2), shoulder: m(3), elbow: m(4), bend: m(5), w: m(6), h: f > 0 && f < 1 ? JUMP.height * 4 * f * (1 - f) : 0 }
}
