// ─────────────────────────────────────────────────────────────────────────────
// Dimorfismo sexual del rostro. `sex` ∈ [−1, 1]: −1 masculino, 0 neutro (sin efecto), +1 femenino.
// No sustituye a los catálogos: se aplica encima del tipo elegido (una nariz «normal» es algo
// mayor en −1 y algo menor en +1), de modo que se puede combinar con cualquier rasgo.
// Son tendencias generales, no reglas: los valores se pueden ajustar a mano después.
// ─────────────────────────────────────────────────────────────────────────────

const split = (sex) => ({ m: Math.max(0, -sex), f: Math.max(0, sex) })

// perfil de anchura de la cabeza: [barbilla, mandíbula, pómulos, frente, coronilla], relativo
const W_TO_MALE = [0.08, 0.12, 0.03, 0.00, 0]
const W_TO_FEMALE = [-0.10, -0.09, 0.00, 0.03, 0]

/** Perfil de anchura y redondeo efectivos de la cabeza. */
export function sexHead(w, rounding, sex) {
  if (!sex) return { w, rounding }
  const { m, f } = split(sex)
  return {
    w: w.map((v, i) => Math.max(0.08, v * (1 + m * W_TO_MALE[i] + f * W_TO_FEMALE[i]))),
    rounding: Math.min(1, Math.max(0, rounding - 0.08 * m + 0.10 * f)),
  }
}

const scale3 = (s, k) => s.map((v) => v * k)

/** Copia del estilo de un rasgo con el dimorfismo aplicado. `kind`: 'eyes' | 'brows' | 'mouth' | 'nose'. */
export function sexStyle(kind, st, sex) {
  if (!st || !sex) return st
  const { m, f } = split(sex)
  switch (kind) {
    case 'eyes':   // algo mayores y abiertos en lo femenino
      return { ...st, size: st.size * (1 + 0.10 * f - 0.04 * m), sy: st.sy * (1 + 0.04 * f) }
    case 'brows':  // más gruesas y rectas en lo masculino; más finas y arqueadas en lo femenino
      return { ...st, T: st.T && st.T * (1 + 0.45 * m - 0.30 * f), arch: st.arch * (1 - 0.30 * m + 0.45 * f) }
    case 'mouth':  // labios más carnosos en lo femenino
      return { ...st, tu: st.tu * (1 + 0.40 * f - 0.20 * m), tl: st.tl * (1 + 0.40 * f - 0.20 * m) }
    case 'nose': {
      if (!st.bridge) return st
      const k = 1 + 0.10 * m - 0.10 * f
      return {
        ...st,
        bridge: { ...st.bridge, s: scale3(st.bridge.s, k) },
        tip: { ...st.tip, s: scale3(st.tip.s, k) },
        alae: { ...st.alae, s: scale3(st.alae.s, k), x: st.alae.x * k },
        nostril: { ...st.nostril, x: st.nostril.x * k },
      }
    }
    default: return st
  }
}
