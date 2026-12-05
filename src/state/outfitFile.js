import { TOPS, BOTTOMS, SHOES, TOP_CTRL, BOTTOM_CTRL } from '../clothes.js'

// Un conjunto de ropa es un archivo .json independiente del avatar:
//   { v: 1, type: 'outfit', name, outfit: { topWear, bottomWear, shoes, beltOn, colores…, garmentP } }

const COLOR_KEYS = ['clothColor', 'pantsColor', 'shoeColor', 'beltColor', 'buttonColor']
const HEX = /^#[0-9a-fA-F]{6}$/
const paramKeys = (ctrl) => ctrl.flatMap(([, items]) => items.map((i) => i[0]))
const PARAM_KEYS = { ...Object.fromEntries(Object.keys(TOPS).map((id) => [id, paramKeys(TOP_CTRL)])),
  ...Object.fromEntries(Object.keys(BOTTOMS).map((id) => [id, paramKeys(BOTTOM_CTRL)])) }

/** Estado del avatar → objeto de archivo de ropa (solo las claves de vestuario). */
export function serializeOutfit(a, name) {
  const outfit = { topWear: a.topWear, bottomWear: a.bottomWear, shoes: a.shoes, beltOn: a.beltOn, garmentP: a.garmentP ?? {} }
  for (const k of COLOR_KEYS) outfit[k] = a[k]
  return { v: 1, type: 'outfit', name: name || 'ropa', outfit }
}

/**
 * Archivo cargado → { patch, name } (o null si no es un conjunto de ropa). Solo se aceptan prendas
 * del catálogo, colores #rrggbb y parámetros conocidos con valor numérico.
 */
export function parseOutfit(obj) {
  const o = obj && obj.type === 'outfit' && obj.outfit
  if (!o || typeof o !== 'object') return null
  const patch = {}
  if (o.topWear in TOPS) patch.topWear = o.topWear
  if (o.bottomWear in BOTTOMS) patch.bottomWear = o.bottomWear
  if (o.shoes in SHOES) patch.shoes = o.shoes
  if (typeof o.beltOn === 'boolean') patch.beltOn = o.beltOn
  for (const k of COLOR_KEYS) if (typeof o[k] === 'string' && HEX.test(o[k])) patch[k] = o[k]
  const gp = {}
  if (o.garmentP && typeof o.garmentP === 'object') {
    for (const [id, vals] of Object.entries(o.garmentP)) {
      if (!PARAM_KEYS[id] || !vals || typeof vals !== 'object') continue
      const clean = {}
      for (const k of PARAM_KEYS[id]) if (typeof vals[k] === 'number') clean[k] = vals[k]
      if (Object.keys(clean).length) gp[id] = clean
    }
  }
  patch.garmentP = gp
  return Object.keys(patch).length > 1 ? { patch, name: obj.name ?? '' } : null
}
