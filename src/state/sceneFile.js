import { BACKDROPS, STAGES, DEFAULT_STAGE } from '../SceneBackground.jsx'
import { BG_TYPES, defaultBackground, sanitizeParams } from '../backgrounds.js'
import { sanitizeFloor, defaultFloor } from '../floors.js'
import { sanitizeLight } from '../lights.js'

// Una escena es un archivo .json independiente del avatar (spec: docs/specs/ESCENARIO.md §3):
//   { v: 1, type: 'scene', name, stage, floor, light, backdrop: { id, color, background } }
// Más adelante se añadirán objetos y cámara en el mismo archivo.

const HEX = /^#[0-9a-fA-F]{6}$/

/** Estado de la escena → objeto de archivo. */
export function serializeScene({ stage, floor, backdrop, bgColor, background, light }, name) {
  return { v: 1, type: 'scene', name: name || 'escena', stage, floor, light, backdrop: { id: backdrop, color: bgColor, background } }
}

/**
 * Archivo cargado → { stage, floor, light, backdrop, bgColor, background } (o null si no es una escena).
 * Todo se valida contra los catálogos: lo desconocido se sustituye por el valor por defecto.
 */
export function parseScene(obj) {
  if (!obj || obj.type !== 'scene') return null
  const bd = obj.backdrop && typeof obj.backdrop === 'object' ? obj.backdrop : {}
  const bg = bd.background && typeof bd.background === 'object' ? bd.background : null
  const type = bg && bg.type in BG_TYPES ? bg.type : null
  return {
    name: obj.name ?? '',
    stage: obj.stage in STAGES ? obj.stage : DEFAULT_STAGE,
    floor: obj.floor ? sanitizeFloor(obj.floor) : defaultFloor(),
    light: sanitizeLight(obj.light),
    backdrop: bd.id in BACKDROPS ? bd.id : 'dark',
    bgColor: typeof bd.color === 'string' && HEX.test(bd.color) ? bd.color : '#3a5a8c',
    background: type ? { v: 1, type, params: sanitizeParams(type, bg.params) } : defaultBackground(),
  }
}
