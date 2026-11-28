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

/** Parámetros completos (comunes con los `overrides` del tipo + propios). */
export function paramDefs(type) {
  const t = BG_TYPES[type]
  const common = Object.fromEntries(
    Object.entries(COMMON_PARAMS).map(([k, d]) => [k, t?.overrides && k in t.overrides ? { ...d, default: t.overrides[k] } : d]),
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
