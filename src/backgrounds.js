// ─────────────────────────────────────────────────────────────────────────────
// Catálogo de fondos paramétricos (spec: docs/specs/FONDOS_PARAMETRICOS.md).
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

export const BG_TYPES = {
  // Cielo: cúpula alrededor de la cámara (la línea del horizonte queda siempre a la altura del ojo).
  // Ver ParametricBackground.jsx (SkyDome) y docs/specs/ESCENARIO.md.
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
  'Día': {},
  'Atardecer': { zenith: '#3b4a86', horizon: '#f2a65a', ground: '#7a5a4e', haze: 0.7, sunAz: 20, sunEl: 6, sunSize: 0.06, sunColor: '#ffb066', sunGlow: 0.9, clouds: 0.45, cloudColor: '#ffd2a6' },
  'Amanecer': { zenith: '#5e7fb8', horizon: '#f6c9a8', ground: '#8a8296', haze: 0.8, sunAz: 335, sunEl: 4, sunSize: 0.05, sunColor: '#ffd9a0', sunGlow: 0.5, clouds: 0.3, cloudColor: '#fff0e0' },
  'Noche': { zenith: '#05081a', horizon: '#1c2a52', ground: '#0d1226', haze: 0.5, sunAz: 330, sunEl: 32, sunSize: 0.035, sunColor: '#dfe8ff', sunGlow: 0.35, clouds: 0.12, cloudColor: '#4a5a86', stars: 0.8 },
  'Nublado': { zenith: '#8c96a3', horizon: '#c9ced6', ground: '#7d8590', haze: 0.7, sunAz: 25, sunEl: 40, sunSize: 0.02, sunColor: '#ffffff', sunGlow: 0.1, clouds: 0.9, cloudColor: '#e6e9ee' },
}
