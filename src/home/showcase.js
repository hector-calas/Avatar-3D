import { createObject } from '../objects.js'
import logIglesia from '../../Registros/iglesia.json'
import logTemplo from '../../Registros/templo_griego.json'
import logGaleon from '../../Registros/galeon.json'
import logCohete from '../../Registros/cohete.json'
import logBiplano from '../../Registros/biplano.json'
import logConstelacion from '../../Registros/constelacion.json'

// «Tus objetos» de la página de inicio (spec: docs/derecha/mundo/formas_curvas_y_montaje.md §5): primero unos cuantos objetos base, de uno en
// uno, y luego seis piezas armándose objeto a objeto con el registro de montaje de `Registros/`. Los nombres están en `i18n.js`
// (`objNames`, `objCats`, `pieceNames`).
//   cat    categoría (clave de `objCats`)            type  tipo del catálogo (clave de `objNames`)
//   p      parámetros que se cambian respecto de los de fábrica
//   morph  { key, from, to }: un parámetro que se mueve de `from` a `to` mientras el objeto está en pantalla
//   r, cz  radio de la esfera que lo contiene y altura de su centro (encuadre de la cámara)

export const BASE_OBJECTS = [
  { cat: 'furniture', type: 'chair', r: 2.2, cz: 1.4 },
  { cat: 'furniture', type: 'sofa', r: 3.4, cz: 1.2, morph: { key: 'seats', from: 1, to: 3 } },
  { cat: 'structures', type: 'column', r: 9, cz: 6, morph: { key: 'height', from: 3, to: 14 } },
  { cat: 'structures', type: 'stairs', r: 6, cz: 2, morph: { key: 'steps', from: 2, to: 10 } },
  { cat: 'nature', type: 'pine', r: 9, cz: 6 },
  { cat: 'nature', type: 'rock', r: 4, cz: 1.5 },
  { cat: 'nature', type: 'campfire', r: 3, cz: 1 },
  { cat: 'devices', type: 'tv', r: 3.5, cz: 1.6 },
  { cat: 'devices', type: 'lamp', r: 4.5, cz: 3 },
  { cat: 'animals', type: 'horse', r: 5, cz: 2.4 },
  { cat: 'vehicles', type: 'car', r: 9, cz: 2 },
  { cat: 'vehicles', type: 'boat', r: 9, cz: 2 },
  { cat: 'vehicles', type: 'plane', r: 14, cz: 3 },
  { cat: 'curves', type: 'lathe', r: 8, cz: 4, p: { perfil: 'jarron', diam: 4, alto: 8 } },
  { cat: 'curves', type: 'hull', r: 14, cz: 2.5, p: { largo: 20, manga: 7, puntal: 4 }, morph: { key: 'proa', from: 0, to: 1 } },
  { cat: 'curves', type: 'tube', r: 7, cz: 4, p: { radio: 0.5, largo: 11, color: undefined }, morph: { key: 'arco', from: 0, to: 270 } },
  { cat: 'curves', type: 'pill', r: 4, cz: 1.5, p: { sx: 4, sy: 3, sz: 4 }, morph: { key: 'redondez', from: 0.25, to: 2 } },
]

/** Los objetos listos para dibujar: el de fábrica con `p` aplicado, en el centro y apoyado en el suelo. */
export function baseObject(item, morphValue) {
  const o = createObject(item.type, [], 0)
  const params = { ...o.params, ...(item.p ?? {}) }
  delete params.color
  if (item.morph && morphValue != null) params[item.morph.key] = morphValue
  return { ...o, id: 'showcase', x: 0, y: 0, lift: 0, yaw: 0, params }
}

// Las piezas: `log` es su registro de montaje; `cam` el encuadre (r = radio de la órbita, h = altura de la cámara, cz = altura del punto que mira)
export const SHOWCASE_PIECES = [
  { id: 'galeon', log: logGaleon, cam: { r: 46, h: 17, cz: 10, fov: 46 } },
  { id: 'iglesia', log: logIglesia, cam: { r: 44, h: 16, cz: 8, fov: 46 } },
  { id: 'cohete', log: logCohete, cam: { r: 52, h: 22, cz: 16, fov: 48 } },
  { id: 'biplano', log: logBiplano, cam: { r: 26, h: 9, cz: 3, fov: 44 } },
  { id: 'templo', log: logTemplo, cam: { r: 36, h: 12, cz: 5, fov: 46 } },
  { id: 'constelacion', log: logConstelacion, cam: { r: 28, h: 11, cz: 7, fov: 44 } },
]
