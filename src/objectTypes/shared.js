// Ayudas para escribir recetas de objetos (ver ../objects.js): piezas y superficies de apoyo.
export const box = (c, s, r = 'color') => ({ k: 'box', c, s, r })
export const cyl = (c, s, r = 'color', top = 1) => ({ k: 'cyl', c, s, r, top })
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const range = (label, min, max, step, def, extra = {}) => ({ label, type: 'range', min, max, step, default: def, ...extra })
export const bool = (label, def, extra = {}) => ({ label, type: 'bool', default: def, ...extra })
export const select = (label, options, optionLabels, def, extra = {}) => ({ label, type: 'select', options, optionLabels, default: def, ...extra })
export const seat = (size, top, center = [0, 0], use = 'sit') => ({ shape: 'box', center, size, top, use })
