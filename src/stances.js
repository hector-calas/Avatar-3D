// Posturas de partida de la pestaña «Posturas» → Acciones. Formato corto de applyPose:
// arR/arL levantar brazo · afR/afL adelantar brazo · eR/eL codo (0–170°) · lfR/lfL adelantar pierna ·
// abdR/abdL apertura lateral · kR/kL doblar rodilla.

export const GENERIC_POSES = [
  { label: 'Reposo', p: {} },
  { label: 'Cruz (T)', p: { arR: 90, arL: 90 } },
  { label: 'A-pose', p: { arR: 45, arL: 45 } },
  { label: 'Atención', p: { afR: -15, afL: -15, eR: 14, eL: 14 } },
]

/** Jyoshinmon Shorin-Ryu. */
export const STANCES = [
  { label: 'Zenkutsu', title: 'Postura adelantada — pierna der. al frente',
    p: { arR: 15, arL: 10, afR: 50, afL: 35, eR: 45, eL: 58, lfR: 45, lfL: -15, kR: -50, kL: 0 } },
  { label: 'Kokutsu', title: 'Postura atrasada — peso en pierna izq.',
    p: { arR: 10, arL: 15, afR: 40, afL: 50, eR: 54, eL: 36, lfR: 25, lfL: 0, kR: -15, kL: -75 } },
  { label: 'Kiba', title: 'Postura del jinete',
    p: { arR: 20, arL: 20, afR: 20, afL: 20, eR: 63, eL: 63, abdR: 40, abdL: 40, kR: -60, kL: -60 } },
  { label: 'Naihanchi', title: 'Postura Naihanchi — más estrecha que kiba',
    p: { arR: 20, arL: 20, afR: 20, afL: 20, eR: 63, eL: 63, abdR: 22, abdL: 22, kR: -40, kL: -40 } },
  { label: 'Shiko', title: 'Postura de sumo',
    p: { arR: 15, arL: 15, afR: 25, afL: 25, eR: 58, eL: 58, abdR: 50, abdL: 50, kR: -75, kL: -75 } },
  { label: 'Nekoashi', title: 'Postura del gato — pie der. al frente, peso en izq.',
    p: { arR: 10, arL: 15, afR: 45, afL: 55, eR: 45, eL: 45, lfR: 30, lfL: 0, kR: -20, kL: -85 } },
  { label: 'Kosa', title: 'Postura cruzada — pie der. cruza detrás del izq.',
    p: { arR: 10, arL: 10, afR: 30, afL: 30, eR: 45, eL: 45, lfR: -12, lfL: 10, kR: -38, kL: -38 } },
  { label: 'Tsuru', title: 'Postura de la grulla — pie der. levantado',
    p: { arR: 90, arL: 20, afR: 20, afL: 40, eR: 45, eL: 54, lfR: 70, lfL: 0, kR: -115, kL: -10 } },
  { label: 'Hachiji', title: 'Postura natural abierta — yoi',
    p: { afR: 10, afL: 10, eR: 9, eL: 9, kR: -5, kL: -5 } },
  { label: 'Heisoku', title: 'Postura formal — heisoku/musubi dachi', p: {} },
]
