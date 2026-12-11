import { OUTFIT_PRESETS } from './clothes.js'
import { FLOOR_PRESETS } from './floors.js'
import { SKY_PRESETS, ROOM_PRESETS } from './backgrounds.js'
import { LIGHT_PRESETS } from './lights.js'
import { OBJECT_TYPES, OBJECT_CATS } from './objects.js'

// ─────────────────────────────────────────────────────────────────────────────
// Argumentos de cada acción del guion (src/script.js), para generar su formulario en el editor
// (panels/CueForm.jsx). Cada argumento tiene `type`: select, range, bool, color, tags, vec3, json o
// gradient; y `default`, el valor que se usa si el evento no lo trae. Un select con `blank` permite
// «ninguno» (el argumento se quita del evento). `options` puede ser una función de un contexto
// ({ shots, emotions }) para listas que dependen de la escena.
// ─────────────────────────────────────────────────────────────────────────────

const names = (o) => Object.keys(o).map((k) => [k, k])
const TARGETS = [[0, 'Avatar 1'], [1, 'Avatar 2'], [2, 'Avatar 3'], [3, 'Avatar 4'], [4, 'Avatar 5'], [5, 'Avatar 6'], ['all', 'Todos'], ['others', 'Todos menos el primero']]
const target = { label: 'Avatar', type: 'select', options: TARGETS, default: 0 }
const MODES = [[1, 'Típico'], [2, 'Variado'], [3, 'Libre']]
const objectTypeTags = Object.entries(OBJECT_TYPES).map(([id, t]) => [id, t.label, OBJECT_CATS[t.cat].label])

export const ACTION_GROUPS = { avatar: 'Avatar', world: 'Escenario', objects: 'Objetos', cast: 'Reparto', camera: 'Cámara' }

/** id → { label, args } (la ayuda larga de cada acción está en ACTIONS, script.js). */
export const ACTION_META = {
  'avatar.random': { label: 'Aspecto aleatorio', args: {
    target, mode: { label: 'Tipo de azar', type: 'select', options: MODES, default: 3 },
    body: { label: 'Cambiar también el cuerpo', type: 'bool', default: false },
    emotion: { label: 'Cambiar también la cara (emoción)', type: 'bool', default: true } } },
  'avatar.outfit': { label: 'Cambiar la ropa', args: {
    target, preset: { label: 'Conjunto', type: 'select', options: names(OUTFIT_PRESETS), blank: 'Al azar (prendas y colores)', default: '' } } },
  'avatar.set': { label: 'Cambiar valores del avatar', args: {
    target, patch: { label: 'Valores (JSON: { "clave": valor })', type: 'json', default: {} } } },
  'avatar.face': { label: 'Poner una emoción', args: {
    target, emotion: { label: 'Emoción', type: 'select', options: (ctx) => ctx.emotions, default: 'happy' },
    intensity: { label: 'Intensidad', type: 'range', min: 0, max: 1.4, step: 0.05, default: 1 } } },
  'avatar.play': { label: 'Empezar su secuencia', args: { target } },
  'avatar.speak': { label: 'Hablar o cantar (boca)', args: { target, on: { label: 'Moviendo la boca', type: 'bool', default: true } } },
  'avatar.die': { label: 'Morir (desaparece)', args: { target } },
  'avatar.revive': { label: 'Revivir', args: { target } },
  'avatar.walk': { label: 'Caminar hasta un punto', args: {
    target, x: { label: 'Destino X', type: 'range', min: -60, max: 60, step: 0.5, default: 0 }, y: { label: 'Destino Y', type: 'range', min: -60, max: 60, step: 0.5, default: 0 },
    gait: { label: 'Cómo', type: 'select', options: [['walk', 'Caminar'], ['jog', 'Trotar'], ['run', 'Correr'], ['sneak', 'Sigiloso']], default: 'walk' },
    speed: { label: 'Velocidad', type: 'range', min: 0.3, max: 2, step: 0.05, default: 1 } } },
  'avatar.gesture': { label: 'Hacer un gesto', args: {
    target, gesture: { label: 'Gesto', type: 'select', options: [['wave', 'Saludar'], ['bow', 'Reverencia'], ['nod', 'Asentir'], ['shake', 'Negar'], ['point', 'Señalar'], ['crouch', 'Agacharse'], ['sit', 'Sentarse'], ['rise', 'Levantarse']], default: 'wave' } } },
  'avatar.turn': { label: 'Girarse hacia', args: {
    target, toward: { label: 'Hacia el avatar', type: 'select', options: TARGETS.slice(0, 6), default: 1 } } },
  'avatar.stop': { label: 'Parar su secuencia', args: { target } },
  'world.set': { label: 'Cambiar el escenario', args: {
    floor: { label: 'Piso', type: 'select', options: names(FLOOR_PRESETS), blank: 'No cambiar', default: '' },
    sky: { label: 'Cielo', type: 'select', options: names(SKY_PRESETS), blank: 'No cambiar', default: '' },
    room: { label: 'Sala', type: 'select', options: names(ROOM_PRESETS), blank: 'No cambiar', default: '' },
    light: { label: 'Luz', type: 'select', options: names(LIGHT_PRESETS), blank: 'La del cielo o la sala', default: '' },
    gradient: { label: 'Fondo degradado', type: 'gradient', default: null } } },
  'objects.ring': { label: 'Objetos en anillo', args: {
    types: { label: 'Objetos (elige los que se repartirán)', type: 'tags', options: objectTypeTags, default: [] },
    n: { label: 'Cuántos', type: 'range', min: 1, max: 60, step: 1, default: 8 },
    radius: { label: 'Radio del anillo', type: 'range', min: 3, max: 40, step: 0.5, default: 10 },
    scale: { label: 'Tamaño', type: 'range', min: 0.3, max: 3, step: 0.05, default: 1 },
    seed: { label: 'Semilla (reparto y tamaños)', type: 'range', min: 1, max: 99, step: 1, default: 1 } } },
  'objects.set': { label: 'Poner una lista de objetos', args: { list: { label: 'Objetos (JSON: lista de { type, x, y… })', type: 'json', default: [] } } },
  'objects.clear': { label: 'Quitar los objetos', args: {} },
  'cast.ring': { label: 'Rodear de avatares', args: {
    n: { label: 'Cuántos más', type: 'range', min: 0, max: 5, step: 1, default: 5 },
    radius: { label: 'Radio del círculo', type: 'range', min: 3, max: 20, step: 0.5, default: 6.5 },
    mode: { label: 'Tipo de azar', type: 'select', options: MODES, default: 3 },
    phase: { label: 'Giro del círculo (grados)', type: 'range', min: 0, max: 360, step: 5, default: 0 } } },
  'cast.clear': { label: 'Dejar solo el primer avatar', args: {} },
  'camera.orbit': { label: 'Cámara que gira', args: {
    center: { label: 'Mira a (x, y, z)', type: 'vec3', default: [0, 0, 3.2] },
    radius: { label: 'Distancia', type: 'range', min: 3, max: 50, step: 0.5, default: 14 },
    height: { label: 'Altura de la cámara', type: 'range', min: 0, max: 40, step: 0.5, default: 4 },
    speed: { label: 'Velocidad (grados por segundo)', type: 'range', min: -120, max: 120, step: 1, default: 20 },
    fov: { label: 'Campo de visión', type: 'range', min: 10, max: 100, step: 1, default: 40 },
    arc: { label: 'Vaivén (grados; 0 = vuelta completa)', type: 'range', min: 0, max: 180, step: 5, default: 0 },
    off: { label: 'Soltar la cámara (deja de girar)', type: 'bool', default: false } } },
  'camera.shot': { label: 'Ir a un encuadre', args: {
    shot: { label: 'Encuadre', type: 'select', options: (ctx) => ctx.shots, default: '' },
    move: { label: 'Duración del movimiento (ms)', type: 'range', min: 0, max: 20000, step: 100, default: 1500 } } },
  'camera.punch': { label: 'Golpe de zoom', args: {
    fov: { label: 'Cuánto (negativo acerca)', type: 'range', min: -25, max: 25, step: 1, default: -6 },
    ms: { label: 'Duración (ms)', type: 'range', min: 50, max: 2000, step: 10, default: 300 } } },
}

/** Valor de un argumento en un evento (o su valor por defecto). */
export const argValue = (cue, key, def) => (key in cue ? cue[key] : def.default)

/** Resumen corto de un evento para la lista del editor. */
export function cueSummary(c) {
  const meta = ACTION_META[c.do]
  if (!meta) return c.do
  const bits = []
  for (const [k, d] of Object.entries(meta.args)) {
    if (!(k in c) || k === 'target') continue
    const v = c[k]
    if (d.type === 'bool') { if (v) bits.push(d.label.split(' (')[0].toLowerCase()) }
    else if (d.type === 'tags') bits.push(`${v.length} tipos`)
    else if (d.type === 'json') bits.push(Array.isArray(v) ? `${v.length} elementos` : `${Object.keys(v).length} valores`)
    else if (d.type === 'gradient') bits.push(v ? 'degradado' : '')
    else if (d.type === 'vec3') bits.push(`(${v.map((x) => +(+x).toFixed(1)).join(', ')})`)
    else bits.push(`${k} ${v}`)
  }
  const t = 'target' in c ? (c.target === 'all' ? 'todos' : c.target === 'others' ? 'los demás' : `avatar ${+c.target + 1}`) : ''
  return [meta.label, t, ...bits].filter(Boolean).join(' · ')
}
