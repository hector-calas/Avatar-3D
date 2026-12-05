// Catálogo de narices y orejas. Todo son elipsoides paramétricos; Face.jsx los coloca
// sobre la superficie de la cabeza activa.

/** bridge/tip/alae: posición (y, z) y escala (sx, sy, sz) en unidades de cabeza; rx = inclinación del puente */
export const NOSES = {
  none: { label: 'Sin nariz' },
  normal: {
    label: 'Normal',
    bridge: { y: 0.06, rx: 0.2, s: [0.065, 0.15, 0.085] },
    tip: { y: -0.08, z: 0.1, s: [0.095, 0.085, 0.095] },
    alae: { x: 0.1, y: -0.1, z: 0.04, s: [0.065, 0.06, 0.06] },
    nostril: { x: 0.04, y: -0.15, z: 0.1 },
  },
  small: {
    label: 'Pequeña',
    bridge: { y: 0.03, rx: 0.15, s: [0.045, 0.09, 0.06] },
    tip: { y: -0.05, z: 0.07, s: [0.07, 0.065, 0.07] },
    alae: { x: 0.07, y: -0.065, z: 0.03, s: [0.045, 0.045, 0.045] },
    nostril: { x: 0.03, y: -0.1, z: 0.07 },
  },
  aquiline: {
    label: 'Aguileña',
    bridge: { y: 0.07, rx: 0.42, s: [0.06, 0.19, 0.11] },
    tip: { y: -0.1, z: 0.11, s: [0.08, 0.085, 0.085] },
    alae: { x: 0.09, y: -0.11, z: 0.04, s: [0.055, 0.055, 0.055] },
    nostril: { x: 0.035, y: -0.16, z: 0.1 },
  },
  wide: {
    label: 'Ancha',
    bridge: { y: 0.05, rx: 0.12, s: [0.09, 0.13, 0.07] },
    tip: { y: -0.07, z: 0.09, s: [0.115, 0.08, 0.09] },
    alae: { x: 0.15, y: -0.09, z: 0.03, s: [0.08, 0.065, 0.06] },
    nostril: { x: 0.06, y: -0.14, z: 0.09 },
  },
  long: {
    label: 'Larga',
    bridge: { y: 0.04, rx: 0.3, s: [0.055, 0.22, 0.08] },
    tip: { y: -0.14, z: 0.17, s: [0.075, 0.11, 0.09] },
    alae: { x: 0.085, y: -0.14, z: 0.06, s: [0.055, 0.055, 0.055] },
    nostril: { x: 0.035, y: -0.2, z: 0.16 },
  },
  // pirámide de cuatro caras: ápice en (0, y+pyr.y); hw = semiancho de la base, hu / hl = alcance hacia arriba / abajo, h = altura
  pyramid: {
    label: 'Punta al frente',
    group: 'pyr',
    pyr: { y: -0.1, hw: 0.12, hu: 0.2, hl: 0.1, h: 0.17 },
  },
  pyramidUp: {
    label: 'Punta arriba · arista',
    group: 'pyr',
    pyr: { y: -0.2, hw: 0.14, hu: 0.5, h: 0.14, up: true },
  },
  pyramidFlat: {
    label: 'Punta arriba · cara',
    group: 'pyr',
    pyr: { y: -0.2, hw: 0.14, hu: 0.5, h: 0.12, up: true, flat: true },
  },
}

/** s = escala del lóbulo (sx, sy, sz); out = separación del cráneo; flare = apertura hacia fuera (rad) */
export const EARS = {
  none: { label: 'Sin orejas' },
  normal: { label: 'Normal', s: [0.06, 0.2, 0.125], out: 0.05, flare: 0.35 },
  small: { label: 'Pequeñas', s: [0.045, 0.14, 0.09], out: 0.04, flare: 0.3 },
  big: { label: 'Grandes', s: [0.07, 0.27, 0.16], out: 0.06, flare: 0.45 },
  flared: { label: 'De soplillo', s: [0.06, 0.22, 0.14], out: 0.09, flare: 1.0 },
  elf: { label: 'Puntiagudas', s: [0.05, 0.19, 0.11], out: 0.05, flare: 0.5, tip: true },
}

/**
 * Cejas. len/T/arch son multiplicadores sobre la ceja base; peak = posición del punto más alto (0..1,
 * 0 = extremo interno); taper = afilado hacia el extremo externo; jitter = irregularidad de los bordes;
 * angular = arco en pico en lugar de curva; join = se prolonga hasta el centro (monoceja).
 */
export const BROWS = {
  none: { label: 'Sin cejas' },
  natural: { label: 'Naturales', len: 1, T: 1, arch: 1, peak: 0.43, taper: 0.65 },
  thick: { label: 'Gruesas', len: 1, T: 1.7, arch: 0.8, peak: 0.45, taper: 0.5 },
  thin: { label: 'Finas', len: 1.05, T: 0.55, arch: 1.1, peak: 0.45, taper: 0.7 },
  arched: { label: 'Arqueadas', len: 1, T: 0.9, arch: 2.1, peak: 0.5, taper: 0.7 },
  straight: { label: 'Rectas', len: 1.05, T: 1, arch: 0, peak: 0.5, taper: 0.25 },
  angular: { label: 'Angulosas', len: 1, T: 1.1, arch: 1.8, peak: 0.4, taper: 0.7, angular: true },
  bushy: { label: 'Pobladas', len: 1.05, T: 1.9, arch: 0.7, peak: 0.45, taper: 0.3, jitter: 0.012 },
  unibrow: { label: 'Monoceja', len: 1, T: 1.5, arch: 0.4, peak: 0.45, taper: 0.5, join: true },
}

/**
 * Ojos. size = tamaño del globo; iris = multiplicador del radio del iris; sy = aplastado vertical (almendra);
 * tilt = inclinación del eje (rad, + = extremo externo hacia arriba); pupil = [ancho, alto] relativos;
 * sclera = color del blanco; bead = ojo-punto (sin iris, solo globo oscuro).
 */
export const EYES = {
  normal: { label: 'Normales', size: 1, iris: 1, sy: 1, tilt: 0, pupil: [1, 1] },
  big: { label: 'Grandes', size: 1.3, iris: 1.15, sy: 1.05, tilt: 0, pupil: [1, 1] },
  small: { label: 'Pequeños', size: 0.8, iris: 0.95, sy: 1, tilt: 0, pupil: [1, 1] },
  almond: { label: 'Rasgados', size: 1.05, iris: 1, sy: 0.72, tilt: 0.2, pupil: [1, 1] },
  droopy: { label: 'Caídos', size: 1, iris: 1, sy: 0.85, tilt: -0.2, pupil: [1, 1] },
  cat: { label: 'De gato', size: 1.1, iris: 1.3, sy: 0.9, tilt: 0.14, pupil: [0.32, 1.9] },
  goat: { label: 'De cabra', size: 1.05, iris: 1.25, sy: 0.95, tilt: 0, pupil: [1.9, 0.5] },
  anime: { label: 'Anime', size: 1.45, iris: 1.45, sy: 1.18, tilt: 0, pupil: [0.9, 0.9] },
  bead: { label: 'Puntos', size: 0.62, iris: 1, sy: 1, tilt: 0, pupil: [1, 1], bead: true, sclera: '#15121a' },
}

/**
 * Bocas. w = multiplicador de anchura; tu/tl = grosor labio superior/inferior; sh = exponente del perfil
 * (0.75 comisuras suaves; menor = más recta y cuadrada); bias = sonrisa fija añadida (− = ceño);
 * skew = torcida fija; minGap = abertura mínima en reposo (deja ver los dientes); teeth = alto máximo de dientes.
 */
export const MOUTHS = {
  none: { label: 'Sin boca' },
  normal: { label: 'Normal', w: 1, tu: 1, tl: 1, sh: 0.75, bias: 0, skew: 0, minGap: 0.008, teeth: 0.05 },
  thin: { label: 'Finos', w: 1.05, tu: 0.4, tl: 0.45, sh: 0.7, bias: 0, skew: 0, minGap: 0.006, teeth: 0.05 },
  full: { label: 'Carnosos', w: 0.95, tu: 1.7, tl: 1.9, sh: 0.8, bias: 0, skew: 0, minGap: 0.012, teeth: 0.05 },
  wide: { label: 'Ancha', w: 1.4, tu: 0.9, tl: 0.95, sh: 0.7, bias: 0.15, skew: 0, minGap: 0.008, teeth: 0.05 },
  small: { label: 'Pequeña', w: 0.62, tu: 1.2, tl: 1.3, sh: 0.6, bias: 0, skew: 0, minGap: 0.01, teeth: 0.05 },
  smirk: { label: 'Torcida', w: 1, tu: 1, tl: 1, sh: 0.75, bias: 0.15, skew: 0.55, minGap: 0.008, teeth: 0.05 },
  grin: { label: 'Dentuda', w: 1.3, tu: 0.7, tl: 0.8, sh: 0.7, bias: 0.55, skew: 0, minGap: 0.1, teeth: 0.1 },
  pout: { label: 'Puchero', w: 0.7, tu: 1.5, tl: 1.7, sh: 0.8, bias: -0.45, skew: 0, minGap: 0.01, teeth: 0.05 },
  line: { label: 'Línea', w: 1, tu: 0.22, tl: 0.22, sh: 0.3, bias: 0, skew: 0, minGap: 0.004, teeth: 0.03 },
  robot: { label: 'Rectangular', w: 0.9, tu: 0.5, tl: 0.5, sh: 0.18, bias: 0, skew: 0, minGap: 0.05, teeth: 0.05 },
}

/**
 * Bigotes. Parámetros para makeMustacheGeo():
 *   w = mult. ancho (relativo a halfWidth de boca)   T = mult. grosor
 *   arch = altura del arco central (× H)            taper = cuánto se afila hacia los extremos
 *   curlAbs = rizo hacia arriba en extremos (unidades absolutas, handlebar)
 *   droopAbs = caída hacia abajo en extremos (unidades absolutas, morsa / fu manchú)
 *   droopStart = absT a partir del cual empieza la caída (0=centro, 1=extremo)
 */
export const MUSTACHES = {
  none:      { label: 'Sin bigote' },
  thin:      { label: 'Lápiz',     w: 0.80, T: 0.55, arch: 0.4, taper: 0.60 },
  chevron:   { label: 'Chevron',   w: 1.00, T: 1.60, arch: 0.5, taper: 0.40 },
  handlebar: { label: 'Guía',      w: 1.30, T: 1.00, arch: 0.9, curlAbs: 0.044, taper: 0.70 },
  walrus:    { label: 'Morsa',     w: 1.10, T: 2.20, arch: 0.2, droopAbs: 0.13, droopStart: 0.32, taper: 0.30 },
  fu_manchu: { label: 'Fu Manchú', w: 0.80, T: 0.65, arch: 0.3, droopAbs: 0.26, droopStart: 0.48, taper: 0.90 },
}

/**
 * Barbas. Parámetros para makeBeardGeo():
 *   height = alto máximo del bump (unidades de cabeza)
 *   sharpness = exponente del falloff (mayor = bordes más duros)
 *   regions: elipses de cobertura — cx/cy en coordenadas de cara; dcy es desplazamiento
 *            relativo a mouthY (negativo = debajo de la boca); rx/ry = semiejes.
 */
export const BEARDS = {
  none: { label: 'Sin barba' },
  stubble: { label: 'Rastrojo', height: 0.010, sharpness: 2.5, regions: [
    { cx: 0,     dcy: -0.07, rx: 0.25, ry: 0.10 },
    { cx:  0.21, dcy: -0.03, rx: 0.14, ry: 0.08 },
    { cx: -0.21, dcy: -0.03, rx: 0.14, ry: 0.08 },
    { cx:  0.24, dcy:  0.07, rx: 0.12, ry: 0.08 },
    { cx: -0.24, dcy:  0.07, rx: 0.12, ry: 0.08 },
  ]},
  goatee: { label: 'Perilla', height: 0.030, sharpness: 2.0, regions: [
    { cx: 0, dcy: -0.04, rx: 0.13, ry: 0.07 },
    { cx: 0, dcy: -0.11, rx: 0.11, ry: 0.08 },
    { cx: 0, dcy: -0.18, rx: 0.08, ry: 0.07 },
  ]},
  short: { label: 'Corta', height: 0.042, sharpness: 1.6, regions: [
    { cx: 0,     dcy: -0.06, rx: 0.22, ry: 0.10 },
    { cx: 0,     dcy: -0.16, rx: 0.16, ry: 0.08 },
    { cx:  0.20, dcy: -0.03, rx: 0.16, ry: 0.08 },
    { cx: -0.20, dcy: -0.03, rx: 0.16, ry: 0.08 },
  ]},
  full: { label: 'Completa', height: 0.058, sharpness: 1.2, regions: [
    { cx: 0,     dcy: -0.06, rx: 0.26, ry: 0.10 },
    { cx: 0,     dcy: -0.16, rx: 0.22, ry: 0.09 },
    { cx:  0.22, dcy: -0.03, rx: 0.18, ry: 0.08 },
    { cx: -0.22, dcy: -0.03, rx: 0.18, ry: 0.08 },
    { cx:  0.26, dcy:  0.06, rx: 0.14, ry: 0.08 },
    { cx: -0.26, dcy:  0.06, rx: 0.14, ry: 0.08 },
    { cx:  0.28, dcy: -0.10, rx: 0.13, ry: 0.08 },
    { cx: -0.28, dcy: -0.10, rx: 0.13, ry: 0.08 },
  ]},
  long: { label: 'Vikinga', height: 0.085, sharpness: 1.0, regions: [
    { cx: 0,     dcy: -0.06, rx: 0.27, ry: 0.10 },
    { cx: 0,     dcy: -0.16, rx: 0.24, ry: 0.10 },
    { cx: 0,     dcy: -0.26, rx: 0.19, ry: 0.09 },
    { cx: 0,     dcy: -0.36, rx: 0.13, ry: 0.08 },
    { cx:  0.22, dcy: -0.03, rx: 0.18, ry: 0.09 },
    { cx: -0.22, dcy: -0.03, rx: 0.18, ry: 0.09 },
    { cx:  0.26, dcy:  0.06, rx: 0.14, ry: 0.08 },
    { cx: -0.26, dcy:  0.06, rx: 0.14, ry: 0.08 },
    { cx:  0.28, dcy: -0.10, rx: 0.14, ry: 0.09 },
    { cx: -0.28, dcy: -0.10, rx: 0.14, ry: 0.09 },
    { cx:  0.14, dcy: -0.26, rx: 0.10, ry: 0.08 },
    { cx: -0.14, dcy: -0.26, rx: 0.10, ry: 0.08 },
  ]},
}

/** Parámetros de ajuste de la nariz (valores neutros). Se aplican sobre cualquier tipo de `NOSES`. */
export const NOSE_PARAMS_DEFAULT = {
  size: 1, width: 1, height: 1, depth: 1, lift: 0, tipY: 0, tipZ: 1, bridge: 1, alae: 1, nostril: 1, smooth: 1,
}

/** [clave, etiqueta, mín, máx, paso, solo orgánicas?] */
export const NOSE_CTRL = [
  ['Tamaño', [
    ['size', 'Tamaño general', 0.5, 1.8, 0.01],
    ['width', 'Anchura', 0.5, 1.8, 0.01],
    ['height', 'Longitud (alto)', 0.5, 1.8, 0.01],
    ['depth', 'Proyección (hacia delante)', 0.3, 2, 0.01],
    ['lift', 'Posición vertical', -0.12, 0.12, 0.005],
  ]],
  ['Orgánicas', [
    ['tipY', 'Punta: subir / bajar', -0.08, 0.08, 0.005, true],
    ['tipZ', 'Punta: proyección', 0.3, 2, 0.01, true],
    ['bridge', 'Puente: grosor', 0.4, 2, 0.01, true],
    ['alae', 'Alas: separación', 0.4, 1.8, 0.01, true],
    ['nostril', 'Fosas: tamaño (0 = sin fosas)', 0, 2, 0.05, true],
    ['smooth', 'Suavidad de la unión', 0.3, 3, 0.05, true],
  ]],
]

/** Copia del estilo de la nariz con los parámetros aplicados (para elipsoides y pirámides). */
export function tweakNose(p, q) {
  if (!p) return p
  const { size, width, height, depth, tipY, tipZ, bridge, alae, nostril, smooth } = { ...NOSE_PARAMS_DEFAULT, ...q }
  const sw = size * width, sh = size * height, sd = size * depth
  if (p.pyr) {
    const { y, hw, hu, hl, h } = p.pyr
    return { ...p, pyr: { ...p.pyr, y: y * sh, hw: hw * sw, hu: hu * sh, hl: hl && hl * sh, h: h * sd } }
  }
  if (!p.bridge) return p
  const sc = (s, a = 1) => [s[0] * sw * a, s[1] * sh, s[2] * sd]
  return {
    ...p,
    k: (p.k ?? 0.035) * smooth,
    bridge: { ...p.bridge, y: p.bridge.y * sh, s: sc(p.bridge.s).map((v, i) => (i === 0 ? v * bridge : v)) },
    tip: { ...p.tip, y: p.tip.y * sh + tipY, z: p.tip.z * sd * tipZ, s: sc(p.tip.s).map((v, i) => (i === 2 ? v * tipZ : v)) },
    alae: { ...p.alae, x: p.alae.x * sw * alae, y: p.alae.y * sh, z: p.alae.z * sd, s: sc(p.alae.s) },
    nostril: nostril > 0 && p.nostril ? { ...p.nostril, x: p.nostril.x * sw, y: p.nostril.y * sh, z: p.nostril.z * sd, size: nostril } : null,
  }
}
