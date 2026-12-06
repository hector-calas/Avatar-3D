// ─────────────────────────────────────────────────────────────────────────────
// Catálogo de fondos paramétricos (spec: docs/derecha/mundo/fondos_parametricos.md).
//
// Cada tipo es una entrada de BG_TYPES con su tabla de parámetros; la interfaz
// (BackgroundPanel.jsx) se genera a partir de esa tabla, así que añadir un tipo
// no requiere tocar la UI. `kind`: '2d' = shader a pantalla completa; '3d' = geometría.
//
// Tipos de parámetro: range {min,max,step}, color, select {options, optionLabels}, bool.
// Un parámetro con `showIf: { otro: 'valor' }` solo se muestra cuando se cumple.
// `overrides` cambia el valor por defecto de un parámetro común para ese tipo.
// ─────────────────────────────────────────────────────────────────────────────

/** Parámetros que aceptan todos los tipos. */
export const COMMON_PARAMS = {
  colorA:    { label: 'Color A',   type: 'color', default: '#1b2233' },
  colorB:    { label: 'Color B',   type: 'color', default: '#3d5a8c' },
  scale:     { label: 'Escala',    type: 'range', min: 0.2, max: 4,   step: 0.05, default: 1 },
  speed:     { label: 'Velocidad', type: 'range', min: 0,   max: 3,   step: 0.05, default: 0.4 },
  softness:  { label: 'Suavidad',  type: 'range', min: 0,   max: 1,   step: 0.01, default: 0.35 },
  intensity: { label: 'Brillo',    type: 'range', min: 0,   max: 1.5, step: 0.01, default: 1 },
  animate:   { label: 'Animar',    type: 'bool',  default: true },
}

/** Condición «hay silueta de horizonte» para mostrar sus parámetros. */
const SIL_ON = { silhouette: ['mountains', 'hills', 'city', 'forest'] }

export const BG_TYPES = {
  // Sala: paredes de geometría real alrededor del piso (con paralaje al orbitar). Ver walls.js.
  room: {
    label: 'Sala',
    kind: '3d',
    keepCommon: [],
    params: {
      material:  { label: 'Pared', type: 'select', options: ['plain', 'shoji', 'wood', 'brick'],
                   optionLabels: { plain: 'Lisa', shoji: 'Shoji (papel)', wood: 'Madera', brick: 'Ladrillo' }, default: 'plain' },
      colorA:    { label: 'Color de la pared', type: 'color', default: '#d9d4c8' },
      colorB:    { label: 'Color del marco / zócalo', type: 'color', default: '#6b4a2b' },
      dado:      { label: 'Zócalo (altura, 0 = sin)', type: 'range', min: 0, max: 6, step: 0.1, default: 0 },
      panel:     { label: 'Tamaño de panel / ladrillo', type: 'range', min: 0.4, max: 3, step: 0.05, default: 1.4, showIf: { material: ['shoji', 'wood', 'brick'] } },
      sides:     { label: 'Paredes', type: 'select', options: ['back', 'corner', 'three', 'all'],
                   optionLabels: { back: 'Solo el fondo', corner: 'Fondo + izquierda', three: 'Fondo + lados', all: 'Las cuatro' }, default: 'three' },
      distance:  { label: 'Distancia a las paredes', type: 'range', min: 14, max: 60, step: 1, default: 32 },
      height:    { label: 'Altura', type: 'range', min: 6, max: 60, step: 0.5, default: 30 },
      ceiling:   { label: 'Techo', type: 'bool', default: false },
      ceilColor: { label: 'Color del techo', type: 'color', default: '#cfcabd', showIf: { ceiling: ['true'] } },
      baseColor: { label: 'Piso de la sala (bajo el piso)', type: 'color', default: '#3a3a40' },
      seed:      { label: 'Variación', type: 'range', min: 1, max: 99, step: 1, default: 5, showIf: { material: ['shoji', 'wood', 'brick'] } },
    },
  },

  // Cielo: cúpula alrededor de la cámara (la línea del horizonte queda siempre a la altura del ojo).
  // Ver ParametricBackground.jsx (SkyDome) y docs/derecha/mundo/entorno.md.
  sky: {
    label: 'Cielo',
    kind: '3d',
    keepCommon: ['intensity', 'speed', 'animate'],
    overrides: { speed: 1, intensity: 1, animate: true },
    params: {
      zenith:    { label: 'Cenit', type: 'color', default: '#2e6fd0' },
      horizon:   { label: 'Horizonte', type: 'color', default: '#bcd8f2' },
      ground:    { label: 'Más allá del piso', type: 'color', default: '#6d7f93' },
      haze:      { label: 'Bruma (altura del horizonte)', type: 'range', min: 0, max: 1, step: 0.01, default: 0.45 },
      sunAz:     { label: 'Sol: dirección (0° = al fondo)', type: 'range', min: 0, max: 360, step: 1, default: 25 },
      sunEl:     { label: 'Sol: altura', type: 'range', min: -10, max: 90, step: 1, default: 40 },
      sunSize:   { label: 'Sol: tamaño', type: 'range', min: 0.01, max: 0.15, step: 0.005, default: 0.04 },
      sunColor:  { label: 'Sol: color', type: 'color', default: '#fff3c4' },
      sunGlow:   { label: 'Sol: resplandor', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5 },
      clouds:    { label: 'Nubes', type: 'range', min: 0, max: 1, step: 0.01, default: 0.35 },
      cloudColor: { label: 'Color de las nubes', type: 'color', default: '#ffffff' },
      stars:     { label: 'Estrellas', type: 'range', min: 0, max: 1, step: 0.01, default: 0 },
      // siluetas de horizonte: capas de relieve, de la más lejana (clara, velada) a la más cercana
      silhouette: { label: 'Horizonte', type: 'select', options: ['none', 'mountains', 'hills', 'city', 'forest'],
                    optionLabels: { none: 'Ninguno', mountains: 'Montañas', hills: 'Colinas', city: 'Ciudad', forest: 'Bosque' }, default: 'none' },
      silLayers:  { label: 'Capas', type: 'range', min: 1, max: 4, step: 1, default: 3, showIf: SIL_ON },
      silHeight:  { label: 'Altura', type: 'range', min: 0.02, max: 0.5, step: 0.005, default: 0.14, showIf: SIL_ON },
      silDetail:  { label: 'Detalle (cuántos accidentes)', type: 'range', min: 3, max: 200, step: 1, default: 14, showIf: SIL_ON },
      silColor:   { label: 'Color de la capa cercana', type: 'color', default: '#2b3a52', showIf: SIL_ON },
      silFog:     { label: 'Velo de las capas lejanas', type: 'range', min: 0, max: 1, step: 0.01, default: 0.6, showIf: SIL_ON },
      windows:    { label: 'Ventanas encendidas', type: 'range', min: 0, max: 1, step: 0.01, default: 0, showIf: { silhouette: ['city'] } },
      silSeed:    { label: 'Variación', type: 'range', min: 1, max: 99, step: 1, default: 7, showIf: SIL_ON },
    },
  },

  gradient: {
    label: 'Degradado',
    kind: '2d',
    // Por defecto reproduce el escenario «Oscuro» (radial, centro más claro, estático).
    overrides: { colorA: '#2a3347', colorB: '#12151c', scale: 0.7, softness: 0, animate: false },
    params: {
      mode:   { label: 'Forma', type: 'select', options: ['linear', 'radial', 'conic'],
                optionLabels: { linear: 'Lineal', radial: 'Radial', conic: 'Cónico' }, default: 'radial' },
      angle:  { label: 'Ángulo', type: 'range', min: 0, max: 360, step: 1, default: 90, showIf: { mode: ['linear', 'conic'] } },
      stops:  { label: 'Colores', type: 'select', options: ['2', '3'],
                optionLabels: { 2: '2 colores', 3: '3 colores' }, default: '2' },
      colorC: { label: 'Color C', type: 'color', default: '#8fb0ff', showIf: { stops: ['3'] } },
    },
  },
}

/** Parámetros completos (comunes con los `overrides` del tipo + propios). `keepCommon` limita cuáles de los comunes aplican. */
export function paramDefs(type) {
  const t = BG_TYPES[type]
  const common = Object.fromEntries(
    Object.entries(COMMON_PARAMS)
      .filter(([k]) => !t?.keepCommon || t.keepCommon.includes(k))
      .map(([k, d]) => [k, t?.overrides && k in t.overrides ? { ...d, default: t.overrides[k] } : d]),
  )
  return { ...common, ...(t?.params ?? {}) }
}

/** ¿Se muestra el parámetro con los valores actuales? */
export const isVisible = (def, params) =>
  !def.showIf || Object.entries(def.showIf).every(([k, ok]) => ok.includes(String(params[k])))

/** Valores por defecto de un tipo. */
export const defaultParams = (type) =>
  Object.fromEntries(Object.entries(paramDefs(type)).map(([k, d]) => [k, d.default]))

export const defaultBackground = (type = 'gradient') => ({ v: 1, type, params: defaultParams(type) })

/** Recorta y completa unos parámetros según la tabla (protege frente a JSON ajeno). */
export function sanitizeParams(type, params = {}) {
  const out = {}
  for (const [k, d] of Object.entries(paramDefs(type))) {
    const v = params[k]
    if (d.type === 'range') out[k] = typeof v === 'number' ? Math.min(d.max, Math.max(d.min, v)) : d.default
    else if (d.type === 'bool') out[k] = typeof v === 'boolean' ? v : d.default
    else if (d.type === 'select') out[k] = d.options.includes(String(v)) ? String(v) : d.default
    else if (d.type === 'color') out[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d.default
  }
  return out
}

/** Puntos de partida del cielo (se aplican sobre los valores por defecto del tipo). */
export const SKY_PRESETS = {
  'Montañas (día)': { silhouette: 'mountains', silColor: '#3d5573', silFog: 0.7, silHeight: 0.17, silDetail: 22, clouds: 0.4 },
  'Montañas (atardecer)': { zenith: '#3b4a86', horizon: '#f2a65a', ground: '#5a4448', haze: 0.7, sunAz: 20, sunEl: 6, sunSize: 0.06, sunColor: '#ffb066', sunGlow: 0.9, clouds: 0.45, cloudColor: '#ffd2a6', silhouette: 'mountains', silColor: '#2a2140', silFog: 0.75, silHeight: 0.2, silDetail: 22 },
  'Colinas': { silhouette: 'hills', silColor: '#4f7a4a', silFog: 0.55, silHeight: 0.09, silDetail: 8, ground: '#4a6b44' },
  'Ciudad (noche)': { zenith: '#05081a', horizon: '#2a3560', ground: '#0d1226', haze: 0.55, sunAz: 330, sunEl: 32, sunSize: 0.03, sunColor: '#dfe8ff', sunGlow: 0.3, clouds: 0.1, cloudColor: '#4a5a86', stars: 0.6, silhouette: 'city', silColor: '#0b0f1e', silFog: 0.5, silHeight: 0.13, silDetail: 28, windows: 0.8 },
  'Bosque (amanecer)': { zenith: '#5e7fb8', horizon: '#f6c9a8', ground: '#2e3a34', haze: 0.8, sunAz: 335, sunEl: 4, sunSize: 0.05, sunColor: '#ffd9a0', sunGlow: 0.5, clouds: 0.3, cloudColor: '#fff0e0', silhouette: 'forest', silColor: '#1d2e2a', silFog: 0.65, silHeight: 0.07, silDetail: 150 },
  'Día': {},
  'Atardecer': { zenith: '#3b4a86', horizon: '#f2a65a', ground: '#7a5a4e', haze: 0.7, sunAz: 20, sunEl: 6, sunSize: 0.06, sunColor: '#ffb066', sunGlow: 0.9, clouds: 0.45, cloudColor: '#ffd2a6' },
  'Amanecer': { zenith: '#5e7fb8', horizon: '#f6c9a8', ground: '#8a8296', haze: 0.8, sunAz: 335, sunEl: 4, sunSize: 0.05, sunColor: '#ffd9a0', sunGlow: 0.5, clouds: 0.3, cloudColor: '#fff0e0' },
  'Noche': { zenith: '#05081a', horizon: '#1c2a52', ground: '#0d1226', haze: 0.5, sunAz: 330, sunEl: 32, sunSize: 0.035, sunColor: '#dfe8ff', sunGlow: 0.35, clouds: 0.12, cloudColor: '#4a5a86', stars: 0.8 },
  'Nublado': { zenith: '#8c96a3', horizon: '#c9ced6', ground: '#7d8590', haze: 0.7, sunAz: 25, sunEl: 40, sunSize: 0.02, sunColor: '#ffffff', sunGlow: 0.1, clouds: 0.9, cloudColor: '#e6e9ee' },
}

/** Puntos de partida de la sala. */
export const ROOM_PRESETS = {
  'Dojo': { material: 'shoji', colorA: '#efe6cf', colorB: '#6b4a2b', dado: 2.2, panel: 1.5, sides: 'three', baseColor: '#2a2420' },
  'Sala blanca': { material: 'plain', colorA: '#e9e6df', colorB: '#8f8a80', dado: 1.6, sides: 'three', baseColor: '#8f8a80' },
  'Estudio oscuro': { material: 'plain', colorA: '#2b2f3a', colorB: '#14161c', dado: 0, sides: 'back', baseColor: '#14161c' },
  'Ladrillo': { material: 'brick', colorA: '#a4573a', colorB: '#6d5a50', dado: 0, panel: 1.2, sides: 'three', baseColor: '#2a2523' },
  'Cabaña de madera': { material: 'wood', colorA: '#b98a5a', colorB: '#6b4426', dado: 0, panel: 1.4, sides: 'all', height: 14, distance: 24, ceiling: true, ceilColor: '#8b5e3c', baseColor: '#46301b' },
}
