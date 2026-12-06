// ─────────────────────────────────────────────────────────────────────────────
// Iluminación de la escena (spec: docs/derecha/mundo/entorno.md §3.3). Tabla de parámetros plana, como
// los pisos y los fondos: el panel se genera de ella (BackgroundPanel con `defs`).
// Tres fuentes: ambiente (hemisférica), luz principal (proyecta la sombra) y relleno.
// Dirección: azimut en grados (0° = detrás del avatar, 180° = delante, a la derecha del avatar
// de 0 a 180) y altura sobre el horizonte.
// ─────────────────────────────────────────────────────────────────────────────

export const LIGHT_DEFS = {
  ambient:    { label: 'Ambiente: intensidad', type: 'range', min: 0, max: 2, step: 0.01, default: 0.75 },
  skyColor:   { label: 'Ambiente: color del cielo', type: 'color', default: '#ffffff' },
  groundColor: { label: 'Ambiente: color del suelo', type: 'color', default: '#8a7f78' },
  keyInt:     { label: 'Principal: intensidad', type: 'range', min: 0, max: 4, step: 0.05, default: 1.9 },
  keyColor:   { label: 'Principal: color', type: 'color', default: '#ffffff' },
  keyAz:      { label: 'Principal: dirección (180° = de frente)', type: 'range', min: 0, max: 360, step: 1, default: 149 },
  keyEl:      { label: 'Principal: altura', type: 'range', min: 5, max: 90, step: 1, default: 34 },
  keyShadow:  { label: 'Principal: proyecta sombra', type: 'bool', default: true },
  fillInt:    { label: 'Relleno: intensidad', type: 'range', min: 0, max: 2, step: 0.01, default: 0.55 },
  fillColor:  { label: 'Relleno: color', type: 'color', default: '#8fb0ff' },
  fillAz:     { label: 'Relleno: dirección', type: 'range', min: 0, max: 360, step: 1, default: 233 },
  fillEl:     { label: 'Relleno: altura', type: 'range', min: 0, max: 90, step: 1, default: 11 },
  emitOn:     { label: 'Las lámparas, el fuego y las pantallas iluminan', type: 'bool', default: true },
  emitInt:    { label: 'Fuerza de esa luz', type: 'range', min: 0, max: 3, step: 0.05, default: 1, showIf: { emitOn: ['true'] } },
}

export const LIGHT_DEFAULT = Object.fromEntries(Object.entries(LIGHT_DEFS).map(([k, d]) => [k, d.default]))

/** Puntos de partida (sobre los valores por defecto, que son el aspecto anterior de la app). */
export const LIGHT_PRESETS = {
  'Estudio': {},
  'Día': { ambient: 0.8, skyColor: '#cfe4ff', groundColor: '#8a7f6a', keyInt: 2.2, keyColor: '#fff4e0', keyAz: 150, keyEl: 55, fillInt: 0.5, fillColor: '#bcd4ff', fillAz: 230, fillEl: 15 },
  'Atardecer': { ambient: 0.55, skyColor: '#ffc9a0', groundColor: '#5a4448', keyInt: 2.0, keyColor: '#ffa860', keyAz: 140, keyEl: 12, fillInt: 0.45, fillColor: '#6a7ad8', fillAz: 230, fillEl: 20 },
  'Amanecer': { ambient: 0.6, skyColor: '#f6d8c8', groundColor: '#6a6478', keyInt: 1.6, keyColor: '#ffd0a8', keyAz: 215, keyEl: 10, fillInt: 0.4, fillColor: '#9ab0ff', fillAz: 130, fillEl: 20 },
  'Noche': { ambient: 0.35, skyColor: '#2a3a6a', groundColor: '#10142a', keyInt: 0.8, keyColor: '#b8c8ff', keyAz: 150, keyEl: 40, fillInt: 0.25, fillColor: '#4a5a9a', fillAz: 230, fillEl: 10 },
  'Nublado': { ambient: 1.1, skyColor: '#d8dde6', groundColor: '#8a909a', keyInt: 0.7, keyColor: '#ffffff', keyAz: 150, keyEl: 60, keyShadow: false, fillInt: 0.3, fillColor: '#ffffff', fillAz: 230, fillEl: 20 },
  'Interior cálido': { ambient: 0.5, skyColor: '#fff1dc', groundColor: '#7a6a5a', keyInt: 1.6, keyColor: '#ffe6c4', keyAz: 150, keyEl: 62, fillInt: 0.4, fillColor: '#ffd8b0', fillAz: 230, fillEl: 15 },
}

/** Qué luz propone cada punto de partida de cielo y sala (se puede cambiar después). */
export const LIGHT_FOR = {
  'Día': 'Día', 'Atardecer': 'Atardecer', 'Amanecer': 'Amanecer', 'Noche': 'Noche', 'Nublado': 'Nublado',
  'Montañas (día)': 'Día', 'Montañas (atardecer)': 'Atardecer', 'Colinas': 'Día', 'Ciudad (noche)': 'Noche', 'Bosque (amanecer)': 'Amanecer',
  'Dojo': 'Interior cálido', 'Sala blanca': 'Estudio', 'Estudio oscuro': 'Estudio', 'Ladrillo': 'Interior cálido', 'Cabaña de madera': 'Interior cálido',
}

/** Completa y recorta unos parámetros de luz según la tabla (protege frente a JSON ajeno). */
export function sanitizeLight(p = {}) {
  const out = {}
  for (const [k, d] of Object.entries(LIGHT_DEFS)) {
    const v = p?.[k]
    if (d.type === 'range') out[k] = typeof v === 'number' ? Math.min(d.max, Math.max(d.min, v)) : d.default
    else if (d.type === 'bool') out[k] = typeof v === 'boolean' ? v : d.default
    else out[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d.default
  }
  return out
}

/** Dirección (vector hacia la luz, desde el origen) a partir de azimut y altura en grados. */
export function lightDir(az, el) {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]
}
