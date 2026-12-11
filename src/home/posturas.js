import { GENERIC_POSES, STANCES } from '../stances.js'

// «Tus posturas» de la página de inicio: una selección de posturas hechas (base, karate, golpes, patadas y pasos de baile) que el avatar va
// tomando una tras otra. Los datos salen de `stances.js` y de los archivos de `Postura y posicion/` (empaquetados con `import.meta.glob`).
// Cada elemento: { fam, name, pose } con `pose` en el formato corto de las posturas (docs/izquierda/avatar/posturas.md).
const sequences = (mods) => Object.values(mods).filter((m) => m?.type === 'sequence' && Array.isArray(m.steps))
const golpes = sequences(import.meta.glob('../../Postura y posicion/Golpes de puno/*.json', { eager: true, import: 'default' }))
const patadas = sequences(import.meta.glob('../../Postura y posicion/Patadas/*.json', { eager: true, import: 'default' }))
const bailes = sequences(import.meta.glob('../../Postura y posicion/Bailes/*/[A-Za-z]*.json', { eager: true, import: 'default' }))

/** Cuánto se aparta una postura del reposo (suma de los ángulos, sin el giro del cuerpo ni la rapidez): sirve para elegir el paso más claro de un golpe. */
const extent = (pose) => Object.entries(pose).reduce((a, [k, v]) => (k === 'yaw' || k === 'sp' || typeof v !== 'number' ? a : a + Math.abs(v)), 0)
const peak = (seq) => seq.steps.reduce((best, s) => (extent(s.pose) > extent(best.pose) ? s : best), seq.steps[0])
/** Los pasos distintos de una secuencia, sin el primero (la preparación). */
const distinct = (seq) => seq.steps.slice(1).filter((s, i, l) => l.findIndex((q) => JSON.stringify(q.pose) === JSON.stringify(s.pose)) === i)

const take = (list, n) => list.slice(0, n)
/** Las secuencias de los bailes por su nombre («YMCA», «Floss», «Dab», «Running man», «Disco»…). */
export const DANCES = Object.fromEntries(bailes.map((q) => [q.name, q]))

/** Una patada y un golpe de puño hechos como secuencias de posturas (las «acciones hechas con posturas» de la tarjeta de acciones). */
export const ACTION_SEQS = { kick: patadas.find((q) => q.name === 'Mae-geri') ?? patadas[0], punch: golpes.find((q) => q.name === 'Oi-zuki') ?? golpes[0] }

export const POSE_SHOW = [
  ...GENERIC_POSES.map((g, i) => ({ fam: 'base', name: g.label, key: ['rest', 'tpose', 'apose', 'attention'][i], pose: g.p })),
  ...take(STANCES, 7).map((s) => ({ fam: 'karate', name: s.label, pose: s.p })),
  ...take(golpes, 3).map((q) => ({ fam: 'punch', name: q.name, pose: peak(q).pose })),
  ...take(patadas, 3).map((q) => ({ fam: 'kick', name: q.name, pose: peak(q).pose })),
  // dos pasos de cada baile (los más claros: el 2.º y el 3.º distintos)
  ...bailes.flatMap((q) => take(distinct(q).slice(0, 3), 2).map((s, k) => ({ fam: 'dance', name: q.name, pose: s.pose, step: k + 1, of: q.steps.length }))),
]

/** Ángulos que cuentan en una postura, de mayor a menor: [[clave corta, grados]…] (sin los casi neutros: los 6° de los brazos caídos y las rodillas sin bloquear). */
export function mainJoints(pose, n = 4) {
  return Object.entries(pose)
    .filter(([k, v]) => typeof v === 'number' && !['yaw', 'sp', 'twR', 'twL', 'hrR', 'hrL'].includes(k) && Math.abs(v) >= 14)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, n)
}
