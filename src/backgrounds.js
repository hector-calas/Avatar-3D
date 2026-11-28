// ─────────────────────────────────────────────────────────────────────────────
// Catálogo de fondos paramétricos (spec: docs/specs/FONDOS_PARAMETRICOS.md).
//
// Cada tipo es una entrada de BG_TYPES con su tabla de parámetros; la interfaz
// (BackgroundPanel.jsx) se genera a partir de esa tabla, así que añadir un tipo
// no requiere tocar la UI. `kind`: '2d' = shader a pantalla completa; '3d' = geometría.
//
// Tipos de parámetro: range {min,max,step}, color, select {options}, bool.
// ─────────────────────────────────────────────────────────────────────────────

/** Parámetros que aceptan todos los tipos. */
export const COMMON_PARAMS = {
  colorA:    { label: 'Color A',  type: 'color', default: '#1b2233' },
  colorB:    { label: 'Color B',  type: 'color', default: '#3d5a8c' },
  scale:     { label: 'Escala',   type: 'range', min: 0.2, max: 4,   step: 0.05, default: 1 },
  speed:     { label: 'Velocidad', type: 'range', min: 0,   max: 3,   step: 0.05, default: 0.4 },
  softness:  { label: 'Suavidad', type: 'range', min: 0,   max: 1,   step: 0.01, default: 0.35 },
  intensity: { label: 'Brillo',   type: 'range', min: 0,   max: 1.5, step: 0.01, default: 1 },
  animate:   { label: 'Animar',   type: 'bool',  default: true },
}

export const BG_TYPES = {
  // Tipo de prueba de A3.1: valida la infraestructura (color, escala, velocidad…).
  // Se sustituirá por `gradient` (A3.2) y `pattern` (A3.3).
  test: {
    label: 'Prueba',
    kind: '2d',
    params: {},
  },
}

/** Parámetros completos (comunes + propios) de un tipo. */
export const paramDefs = (type) => ({ ...COMMON_PARAMS, ...(BG_TYPES[type]?.params ?? {}) })

/** Valores por defecto de un tipo. */
export const defaultParams = (type) =>
  Object.fromEntries(Object.entries(paramDefs(type)).map(([k, d]) => [k, d.default]))

export const defaultBackground = (type = 'test') => ({ v: 1, type, params: defaultParams(type) })

/** Recorta y completa unos parámetros según la tabla (protege frente a JSON ajeno). */
export function sanitizeParams(type, params = {}) {
  const out = {}
  for (const [k, d] of Object.entries(paramDefs(type))) {
    const v = params[k]
    if (d.type === 'range') out[k] = typeof v === 'number' ? Math.min(d.max, Math.max(d.min, v)) : d.default
    else if (d.type === 'bool') out[k] = typeof v === 'boolean' ? v : d.default
    else if (d.type === 'select') out[k] = d.options.includes(v) ? v : d.default
    else if (d.type === 'color') out[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d.default
  }
  return out
}
