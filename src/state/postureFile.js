import { patchToPose, poseToPatch } from './avatarState.js'

// Una postura es un archivo .json:
//   { v: 1, type: 'posture', name, pose: { arR..kL, yaw }, pos?: { x, y, yaw } }
// `pos` (posición en el escenario) solo está si se marcó «Incluir posición». La altura Z nunca
// se guarda: la calcula el contacto con el suelo. Los pasos de una secuencia usan el mismo formato.

/** Estado del avatar → { pose, pos? } (la parte común a posturas y pasos de secuencia). */
export function capturePosture(a, withPos) {
  const out = { pose: { ...patchToPose(a), yaw: a.poseBodyYaw } }
  if (withPos) out.pos = { x: a.avatarX, y: a.avatarY, yaw: a.avatarYaw }
  return out
}

/** { pose, pos? } → parche del estado del avatar. */
export function postureToPatch(entry) {
  const { yaw = 0, ...p } = entry.pose
  const patch = { ...poseToPatch(p), poseBodyYaw: typeof yaw === 'number' ? yaw : 0 }
  const pos = entry.pos
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
    patch.avatarX = pos.x; patch.avatarY = pos.y
    patch.avatarYaw = typeof pos.yaw === 'number' ? pos.yaw : 0
  }
  return patch
}

/** Estado del avatar → objeto de archivo de postura. */
export function serializePosture(a, name, withPos) {
  return { v: 1, type: 'posture', name: name || 'postura', ...capturePosture(a, withPos) }
}

/** Archivo de postura → { name, pose, pos? } (o null). Es el formato de un paso de secuencia. */
export function parsePostureEntry(obj) {
  let entry = obj
  if (obj && obj.postures && typeof obj.postures === 'object') entry = Object.values(obj.postures)[0]
  if (!entry || !entry.pose || typeof entry.pose !== 'object') return null
  const out = { name: entry.name ?? entry.label ?? '', pose: entry.pose }
  if (entry.pos && typeof entry.pos.x === 'number' && typeof entry.pos.y === 'number') out.pos = entry.pos
  return out
}

/**
 * Archivo cargado → { patch, name, hasPos } (o null si no es una postura).
 * También acepta el archivo antiguo de varias posturas ({ v:1, postures:{…} }): usa la primera.
 */
export function parsePosture(obj) {
  let entry = obj
  if (obj && obj.postures && typeof obj.postures === 'object') entry = Object.values(obj.postures)[0]
  if (!entry || !entry.pose || typeof entry.pose !== 'object') return null
  return { patch: postureToPatch(entry), name: entry.name ?? entry.label ?? '', hasPos: !!entry.pos }
}
