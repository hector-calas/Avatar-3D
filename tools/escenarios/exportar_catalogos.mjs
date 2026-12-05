// Vuelca a JSON los catálogos de la aplicación que usa el generador de escenarios (lib.py):
// puntos de partida de piso, cielo, sala y luz, y los rangos de los parámetros de cada objeto.
// Uso: node tools/escenarios/exportar_catalogos.mjs   → tools/escenarios/catalogos.json
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const imp = (f) => import(pathToFileURL(path.join(raiz, 'src', f)).href)
const { FLOOR_PRESETS } = await imp('floors.js')
const { SKY_PRESETS, ROOM_PRESETS } = await imp('backgrounds.js')
const { LIGHT_PRESETS, LIGHT_DEFAULT, LIGHT_FOR } = await imp('lights.js')
const { OBJECT_TYPES } = await imp('objects.js')
const { OUTFIT_PRESETS } = await imp('clothes.js')
const objetos = {}
for (const [id, t] of Object.entries(OBJECT_TYPES)) {
  objetos[id] = { cat: t.cat, label: t.label, colores: Object.fromEntries(Object.entries(t.colors).map(([k, [l, c]]) => [k, c])),
    params: Object.fromEntries(Object.entries(t.params).map(([k, d]) => [k, { tipo: d.type, min: d.min, max: d.max, def: d.default, opciones: d.options }])) }
}
fs.writeFileSync(path.join(raiz, 'tools', 'escenarios', 'catalogos.json'),
  JSON.stringify({ pisos: FLOOR_PRESETS, cielos: SKY_PRESETS, salas: ROOM_PRESETS, luces: LIGHT_PRESETS, luzBase: LIGHT_DEFAULT, luzPara: LIGHT_FOR, objetos, conjuntos: OUTFIT_PRESETS }, null, 1))
console.log('catalogos.json:', Object.keys(objetos).length, 'tipos de objeto,', Object.keys(FLOOR_PRESETS).length, 'pisos,', Object.keys(SKY_PRESETS).length, 'cielos,', Object.keys(ROOM_PRESETS).length, 'salas')
