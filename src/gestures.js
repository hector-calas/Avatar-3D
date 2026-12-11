// Gestos y cambios de posición: acciones con principio y fin hechas de pasos de postura (formato corto de applyPose:
// arR/arL levantar brazo · afR/afL adelantar brazo · eR/eL codo · lfR/lfL adelantar pierna · kR/kL rodilla ·
// tb inclinar el tronco · hh girar la cabeza · hp asentir · hl inclinar la cabeza; grados). Spec: docs/derecha/produccion/acciones.md.
//
// Cada paso es { ms, pose }: `pose` se SUMA a la postura que el avatar tenía al empezar (solo cambia lo indicado), y el
// movimiento lo suaviza el muelle de Body2 (`sp` = velocidad de transición). Al terminar vuelve a la postura de antes,
// salvo en los gestos con `stay: true` (agacharse, sentarse), que se quedan hasta que se pide otro (p. ej. «Levantarse»).
// `absolute: true` ignora la postura de antes (el paso es la pose entera).

export const GESTURES = {
  bow:    { label: 'Reverencia', group: 'gesto', returnMs: 700, sp: 1.2, steps: [{ ms: 750, pose: { tb: 40, hp: 15 } }, { ms: 600, pose: { tb: 40, hp: 15 } }] },
  nod:    { label: 'Asentir', group: 'gesto', returnMs: 200, sp: 3, steps: [{ ms: 230, pose: { hp: 20 } }, { ms: 230, pose: { hp: -3 } }, { ms: 230, pose: { hp: 20 } }, { ms: 230, pose: { hp: -3 } }] },
  shake:  { label: 'Negar', group: 'gesto', returnMs: 200, sp: 3, steps: [{ ms: 250, pose: { hh: 35 } }, { ms: 250, pose: { hh: -35 } }, { ms: 250, pose: { hh: 35 } }, { ms: 250, pose: { hh: -35 } }] },
  point:  { label: 'Señalar', group: 'gesto', returnMs: 600, sp: 1.8, steps: [{ ms: 400, pose: { afR: 85, arR: 0, eR: 4, hh: -15 } }, { ms: 1100, pose: { afR: 85, arR: 0, eR: 4, hh: -15 } }] },
  crouch: { label: 'Agacharse', group: 'posición', stay: true, sp: 1.2, steps: [{ ms: 700, pose: { lfR: 70, lfL: 70, kR: -125, kL: -125, tb: 20, afR: 30, afL: 30 } }] },
  sit:    { label: 'Sentarse', group: 'posición', stay: true, sp: 1.2, steps: [{ ms: 800, pose: { lfR: 90, lfL: 90, kR: -90, kL: -90 } }] },
  rise:   { label: 'Levantarse', group: 'rise', stay: true, absolute: true, sp: 1.2, steps: [{ ms: 700, pose: {} }] },
}
