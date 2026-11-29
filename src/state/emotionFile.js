import { NEUTRAL } from '../emotions.js'
import { roundPose } from './useEmotions.js'

// Una emoción es un archivo .json con la expresión facial actual (los parámetros de la pose):
//   { v: 1, type: 'emotion', name, pose: { smile, browHeight, … } }

/** Pose facial → objeto de archivo de emoción. */
export function serializeEmotion(pose, name) {
  return { v: 1, type: 'emotion', name: name || 'emocion', pose: roundPose(pose) }
}

/**
 * Archivo cargado → { pose, name } (o null si no es una emoción). Solo se aceptan los parámetros
 * conocidos con valor numérico. También acepta el archivo antiguo de varias emociones propias
 * ({ v:1, emotions:{…} }): usa la primera.
 */
export function parseEmotion(obj) {
  let entry = obj
  if (obj && obj.emotions && typeof obj.emotions === 'object') entry = Object.values(obj.emotions)[0]
  if (!entry || !entry.pose || typeof entry.pose !== 'object') return null
  const pose = {}
  for (const [k, v] of Object.entries(entry.pose)) if (k in NEUTRAL && typeof v === 'number') pose[k] = v
  return Object.keys(pose).length ? { pose, name: entry.name ?? entry.label ?? '' } : null
}
