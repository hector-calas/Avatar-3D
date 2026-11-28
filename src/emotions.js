// ─────────────────────────────────────────────────────────────────────────────
// Modelo emocional: una "pose" es un vector de parámetros físicos de la cara.
// Una emoción es simplemente una pose con nombre. Para definir una nueva,
// añade una entrada a EMOTIONS (solo los parámetros que difieren de NEUTRAL).
// ─────────────────────────────────────────────────────────────────────────────

export const PARAM_DEFS = [
  // grupo, clave, etiqueta, min, max
  ['Ojos', 'eyeOpen', 'Apertura de párpados', 0, 1],
  ['Ojos', 'squint', 'Entrecerrar (mejillas)', 0, 1],
  ['Ojos', 'pupil', 'Pupila (dilatación)', 0.5, 1.5],
  ['Cejas', 'browHeight', 'Altura de cejas', -1, 1],
  ['Cejas', 'browTilt', 'Inclinación (+ triste / − enfado)', -1, 1],
  ['Boca', 'smile', 'Sonrisa (− ceño)', -1, 1],
  ['Boca', 'asym', 'Asimetría (mueca)', -1, 1],
  ['Boca', 'mouthOpen', 'Apertura de boca', 0, 1],
  ['Boca', 'mouthWidth', 'Anchura de boca', -1, 1],
  ['Piel', 'blush', 'Rubor', 0, 1],
  ['Cabeza y mirada', 'headPitch', 'Cabeceo (+ abajo)', -0.4, 0.4],
  ['Cabeza y mirada', 'headYaw', 'Giro lateral', -0.5, 0.5],
  ['Cabeza y mirada', 'headRoll', 'Inclinación lateral', -0.4, 0.4],
  ['Cabeza y mirada', 'gazeX', 'Mirada horizontal', -1, 1],
  ['Cabeza y mirada', 'gazeY', 'Mirada vertical', -1, 1],
].map(([group, key, label, min, max]) => ({ group, key, label, min, max }))

export const NEUTRAL = {
  eyeOpen: 0.72,
  squint: 0,
  pupil: 1,
  browHeight: 0,
  browTilt: 0,
  smile: 0.2,
  asym: 0,
  mouthOpen: 0,
  mouthWidth: 0,
  blush: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  gazeX: 0,
  gazeY: 0,
}

export const EMOTIONS = {
  neutral: { label: 'Neutral', pose: {} },
  happy: {
    label: 'Alegría',
    pose: { eyeOpen: 0.78, squint: 0.5, browHeight: 0.25, browTilt: 0.1, smile: 0.95, mouthOpen: 0.3, mouthWidth: 0.6, blush: 0.35, pupil: 1.1, headRoll: 0.05 },
  },
  sad: {
    label: 'Tristeza',
    pose: { eyeOpen: 0.55, browHeight: 0.05, browTilt: 0.9, smile: -0.7, mouthWidth: -0.2, pupil: 1.12, headPitch: 0.16, gazeY: -0.55 },
  },
  angry: {
    label: 'Enfado',
    pose: { eyeOpen: 0.78, squint: 0.45, browHeight: -0.55, browTilt: -1, smile: -0.5, mouthOpen: 0.14, mouthWidth: 0.2, blush: 0.3, pupil: 0.75, headPitch: 0.1 },
  },
  surprised: {
    label: 'Sorpresa',
    pose: { eyeOpen: 1, browHeight: 1, browTilt: 0.1, smile: 0, mouthOpen: 0.85, mouthWidth: -0.55, pupil: 0.8, headPitch: -0.1 },
  },
  fear: {
    label: 'Miedo',
    pose: { eyeOpen: 1, browHeight: 0.6, browTilt: 0.85, smile: -0.2, mouthOpen: 0.45, mouthWidth: 0.7, pupil: 1.35, headPitch: -0.05, gazeY: 0.2 },
  },
  disgust: {
    label: 'Asco',
    pose: { eyeOpen: 0.55, squint: 0.6, browHeight: -0.25, browTilt: -0.6, smile: -0.5, asym: 0.2, mouthOpen: 0.25, mouthWidth: -0.3, headPitch: -0.08, headRoll: -0.1 },
  },
  contempt: {
    label: 'Desprecio',
    pose: { eyeOpen: 0.6, squint: 0.2, browHeight: 0.1, smile: 0.05, asym: 0.9, headRoll: 0.08, headYaw: 0.15, gazeX: -0.5 },
  },
  thinking: {
    label: 'Pensativo',
    pose: { browHeight: 0.35, browTilt: 0.2, smile: 0, mouthWidth: -0.3, headRoll: 0.1, headYaw: -0.15, gazeX: 0.7, gazeY: 0.6 },
  },
  embarrassed: {
    label: 'Vergüenza',
    pose: { eyeOpen: 0.62, browTilt: 0.5, smile: 0.3, mouthWidth: -0.1, blush: 1, headPitch: 0.15, headRoll: 0.12, gazeX: -0.6, gazeY: -0.5 },
  },
}

export const clampParam = (key, v) => {
  const d = PARAM_DEFS.find((p) => p.key === key)
  return d ? Math.min(d.max, Math.max(d.min, v)) : v
}

/** Mezcla dos poses: a→b con factor k (k>1 exagera, k<1 atenúa). */
export const blend = (a, b, k) => {
  const out = {}
  for (const key of Object.keys(NEUTRAL)) {
    const va = a[key] ?? NEUTRAL[key]
    const vb = b[key] ?? NEUTRAL[key]
    out[key] = clampParam(key, va + (vb - va) * k)
  }
  return out
}

/** Pose completa de una emoción a una intensidad dada (0 = neutral, 1 = definida, >1 exagerada). */
export const emotionPose = (emotion, intensity = 1) =>
  blend(NEUTRAL, { ...NEUTRAL, ...emotion.pose }, intensity)
