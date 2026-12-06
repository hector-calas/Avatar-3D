import { makeDefaults, serializeAvatar, parseAvatar } from './avatarState.js'
import { sanitizePose, roundPose } from './useEmotions.js'
import { serializeSequence, parseSequence } from './sequenceState.js'

// El reparto: la lista de avatares de la escena (spec: docs/izquierda/elenco/avatares.md). Cada avatar guarda su
// estado (un objeto, ver avatarState.js), su estado facial (pose, emoción e intensidad) y su secuencia
// de posturas (`seq`: { name, loop, steps }, ver sequenceState.js). En el archivo
// de escena cada uno es el mismo objeto que el archivo de avatar suelto: `serializeActor`/`parseActor`.

export const MAX_AVATARS = 6

/** Estado facial inicial de un avatar nuevo. */
export const defaultEmo = () => ({ pose: sanitizePose(), emotionId: 'neutral', intensity: 1, speaking: false })

/** Avatar nuevo (valores por defecto) como elemento del reparto, sin identificador. */
export const emptySeq = () => ({ name: '', loop: true, relative: false, steps: [] })
export const newActor = (over = {}) => ({ name: '', a: { ...makeDefaults(), ...over }, emo: defaultEmo(), seq: emptySeq() })

/** Sitio libre en el escenario para el avatar número `count` (0 = el centro): 5, −5, 10, −10… */
export const slotX = (count) => (count === 0 ? 0 : (count % 2 ? 1 : -1) * Math.ceil(count / 2) * 5)

/** Elemento del reparto → objeto de archivo (el mismo formato que el archivo de un avatar suelto). */
export function serializeActor({ name, a, emo, seq }) {
  // el nombre vacío se conserva vacío (en la lista se muestra «Avatar N»); serializeAvatar lo cambiaría por «avatar»
  return { ...serializeAvatar(a, name), name: name ?? '', pose: roundPose(emo.pose), emotionId: emo.emotionId, intensity: emo.intensity,
    ...(seq?.steps.length ? { sequence: serializeSequence(seq) } : {}) }
}

/** Objeto de archivo → elemento del reparto (o null si no es un avatar). Todo se valida. */
export function parseActor(obj) {
  if (!obj || typeof obj !== 'object' || ![1, 2].includes(obj.v)) return null
  return {
    name: typeof obj.name === 'string' ? obj.name.slice(0, 40) : '',
    a: { ...makeDefaults(), ...parseAvatar(obj) },
    emo: {
      pose: sanitizePose(obj.pose),
      emotionId: typeof obj.emotionId === 'string' ? obj.emotionId : null,
      intensity: typeof obj.intensity === 'number' && Number.isFinite(obj.intensity) ? Math.min(1.4, Math.max(0, obj.intensity)) : 1,
      speaking: false,
    },
    seq: parseSequence(obj.sequence) ?? emptySeq(),   // una secuencia no válida deja la del avatar vacía
  }
}
