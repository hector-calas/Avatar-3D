import { BACKDROPS, STAGES, DEFAULT_STAGE } from '../SceneBackground.jsx'
import { BG_TYPES, defaultBackground, sanitizeParams } from '../backgrounds.js'
import { sanitizeFloor, defaultFloor } from '../floors.js'
import { sanitizeLight } from '../lights.js'
import { sanitizeObjects } from '../objects.js'
import { serializeActor, parseActor, MAX_AVATARS } from './castFile.js'
import { sanitizeCamera } from '../cameras.js'
import { sanitizeScript, serializeScript } from '../script.js'

// Una escena es un archivo .json independiente del avatar (spec: docs/derecha/mundo/entorno.md §3):
//   { v: 1, type: 'scene', name, stage, floor, light, objects, objGravity?, avatars, camera, script, backdrop: { id, color, background } }
// Los objetos, los avatares, la cámara y el guion son opcionales (docs/derecha/mundo/objetos.md §8, docs/izquierda/elenco/avatares.md): una
// escena sin `avatars` deja los avatares que haya y una sin `camera` la deja sin encuadres.

const HEX = /^#[0-9a-fA-F]{6}$/

/** Islas del vacío (wildIslands.js): { on, seed }. Una escena sin el campo no las tiene (así no cambian las escenas anteriores ni sus vídeos). */
export const WILD_DEFAULT = { on: true, seed: 7 }
export function sanitizeWild(w) {
  if (!w || typeof w !== 'object') return { ...WILD_DEFAULT, on: false }
  const seed = typeof w.seed === 'number' && Number.isFinite(w.seed) ? Math.min(9999, Math.max(0, Math.round(w.seed))) : WILD_DEFAULT.seed
  return { on: w.on === true, seed }
}

/** Estado de la escena → objeto de archivo. */
export function serializeScene({ stage, floor, backdrop, bgColor, background, light, objects = [], avatars, camera, script, wild, objGravity }, name) {
  return { v: 1, type: 'scene', name: name || 'escena', stage, floor, light, objects, ...(wild ? { wild } : {}), ...(objGravity === false ? { objGravity: false } : {}), ...(avatars ? { avatars: avatars.map(serializeActor) } : {}), ...(camera ? { camera } : {}), ...(script && script.cues.length ? { script: serializeScript(script) } : {}), backdrop: { id: backdrop, color: bgColor, background } }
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
    objects: sanitizeObjects(obj.objects),
    wild: sanitizeWild(obj.wild),
    objGravity: obj.objGravity !== false,   // sin el campo, activada (las escenas anteriores no cambian)
    avatars: (() => {
      if (!Array.isArray(obj.avatars)) return null
      if (obj.avatars.length === 0) return []   // `avatars: []` es una escena sin avatares (se guarda y se carga así)
      const list = obj.avatars.slice(0, MAX_AVATARS).map(parseActor).filter(Boolean)
      return list.length ? list : null   // con avatares, pero ninguno válido: se conservan los actuales
    })(),
    camera: sanitizeCamera(obj.camera),
    script: obj.script ? sanitizeScript(obj.script) : null,   // sin guion, el de la escena queda vacío
    backdrop: bd.id in BACKDROPS ? bd.id : 'dark',
    bgColor: typeof bd.color === 'string' && HEX.test(bd.color) ? bd.color : '#3a5a8c',
    background: type ? { v: 1, type, params: sanitizeParams(type, bg.params) } : defaultBackground(),
  }
}
