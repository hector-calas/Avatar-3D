// Ananku kata — Jyoshinmon Shorin-Ryu
// 22 keyframes: Yoi (0) + 20 técnicas (1-20) + Yame (21)
//
// yaw: giro del cuerpo en grados desde la cámara
//   0 = de frente,  -60 = 2:00,  +30 = 11:00,
//  +90 = 9:00,  -90 = 3:00,  180 = 6:00
//
// p = pose params compatibles con applyPose()
//   arR/arL  levantar brazo  (0–160 °)
//   afR/afL  adelantar brazo (-20–130 °)
//   eR/eL    doblar codo     (0–1)
//   lfR/lfL  adelantar pierna (-50–160 °)
//   abdR/abdL apertura lateral (0–90 °)
//   kR/kL    doblar rodilla  (0–(-150) °)

export const ANANKU = [
  // ── 0: Yoi ─────────────────────────────────────────────────────────────────
  { n: 0, label: 'Yoi', direction: '12:00',
    stance: 'Hachiji-dachi', tech: 'Preparación',
    yaw: 0,
    p: { afR:5, afL:5, eR:0.1, eL:0.1, kR:-5, kL:-5 } },

  // ── 1: Giro a 2:00, neko-ashi izq., bloqueo lateral izq. ──────────────────
  { n: 1, label: '2:00 — Uke', direction: '2:00',
    stance: 'Neko-ashi-dachi (izq.)', tech: 'Bloqueo lateral izquierdo',
    yaw: -60,
    p: { arR:5, arL:30, afR:-15, afL:62, eR:0.8, eL:0.5,
         lfR:-5, lfL:28, kR:-78, kL:-18 } },

  // ── 2: Puñetazo trasero izq. a 2:00 ───────────────────────────────────────
  { n: 2, label: '2:00 — Zuki', direction: '2:00',
    stance: 'Seisan-dachi (izq.)', tech: 'Puñetazo trasero izquierdo',
    yaw: -60,
    p: { arR:5, arL:5, afR:-15, afL:95, eR:0.8, eL:0,
         lfR:-35, lfL:35, kR:-8, kL:-42 } },

  // ── 3: Giro a 11:00, neko-ashi der., bloqueo lateral der. ─────────────────
  { n: 3, label: '11:00 — Uke', direction: '11:00',
    stance: 'Neko-ashi-dachi (der.)', tech: 'Bloqueo lateral derecho',
    yaw: 30,
    p: { arR:30, arL:5, afR:62, afL:-15, eR:0.5, eL:0.8,
         lfR:28, lfL:-5, kR:-18, kL:-78 } },

  // ── 4: Puñetazo trasero der. a 11:00 ──────────────────────────────────────
  { n: 4, label: '11:00 — Zuki', direction: '11:00',
    stance: 'Seisan-dachi (der.)', tech: 'Puñetazo trasero derecho',
    yaw: 30,
    p: { arR:5, arL:5, afR:95, afL:-15, eR:0, eL:0.8,
         lfR:35, lfL:-35, kR:-42, kL:-8 } },

  // ── 5: Giro a 9:00, neko-ashi izq., bloqueo lateral izq. ──────────────────
  { n: 5, label: '9:00 — Uke', direction: '9:00',
    stance: 'Neko-ashi-dachi (izq.)', tech: 'Bloqueo lateral izquierdo',
    yaw: 90,
    p: { arR:5, arL:30, afR:-15, afL:62, eR:0.8, eL:0.5,
         lfR:-5, lfL:28, kR:-78, kL:-18 } },

  // ── 6: 9:00 — Seisan izq., puñetazo derecho ───────────────────────────────
  { n: 6, label: '9:00 — Zuki', direction: '9:00',
    stance: 'Seisan-dachi (izq.)', tech: 'Puñetazo derecho',
    yaw: 90,
    p: { arR:5, arL:5, afR:95, afL:-15, eR:0, eL:0.8,
         lfR:-35, lfL:38, kR:-8, kL:-42 } },

  // ── 7: 9:00 — Mae-geri derecho ────────────────────────────────────────────
  { n: 7, label: '9:00 — Geri', direction: '9:00',
    stance: 'Mae-geri (der.)', tech: 'Patada frontal derecha',
    yaw: 90,
    p: { arR:15, arL:15, afR:50, afL:40, eR:0.5, eL:0.5,
         lfR:70, lfL:0, kR:-115, kL:-10 } },

  // ── 8: Giro a 3:00, neko-ashi der., bloqueo lateral der. ──────────────────
  { n: 8, label: '3:00 — Uke', direction: '3:00',
    stance: 'Neko-ashi-dachi (der.)', tech: 'Bloqueo lateral derecho',
    yaw: -90,
    p: { arR:30, arL:5, afR:62, afL:-15, eR:0.5, eL:0.8,
         lfR:28, lfL:-5, kR:-18, kL:-78 } },

  // ── 9: 3:00 — Mae-geri izquierdo ──────────────────────────────────────────
  { n: 9, label: '3:00 — Geri', direction: '3:00',
    stance: 'Mae-geri (izq.)', tech: 'Patada frontal izquierda',
    yaw: -90,
    p: { arR:15, arL:15, afR:40, afL:50, eR:0.5, eL:0.5,
         lfR:0, lfL:70, kR:-10, kL:-115 } },

  // ── 10: Giro a 12:00, neko-ashi izq., bloqueo lateral izq. ────────────────
  { n: 10, label: '12:00 — Uke', direction: '12:00',
    stance: 'Neko-ashi-dachi (izq.)', tech: 'Bloqueo lateral izquierdo',
    yaw: 0,
    p: { arR:5, arL:30, afR:-15, afL:62, eR:0.8, eL:0.5,
         lfR:-5, lfL:28, kR:-78, kL:-18 } },

  // ── 11: 12:00 — Seisan der., puñetazo derecho ─────────────────────────────
  { n: 11, label: '12:00 — Zuki', direction: '12:00',
    stance: 'Seisan-dachi (der.)', tech: 'Puñetazo derecho',
    yaw: 0,
    p: { arR:5, arL:5, afR:95, afL:-15, eR:0, eL:0.8,
         lfR:38, lfL:-35, kR:-42, kL:-8 } },

  // ── 12: Giro a 1:00, seisan izq., golpe de antebrazo der. ─────────────────
  { n: 12, label: '1:00 — Uken', direction: '1:00',
    stance: 'Seisan-dachi (izq.)', tech: 'Golpe de antebrazo derecho',
    yaw: -30,
    p: { arR:30, arL:5, afR:72, afL:0, eR:0.6, eL:0.4,
         lfR:-35, lfL:38, kR:-8, kL:-42 } },

  // ── 13: Giro a 2:00, neko-ashi der., bloqueo lateral der. ─────────────────
  { n: 13, label: '2:00 — Uke', direction: '2:00',
    stance: 'Neko-ashi-dachi (der.)', tech: 'Bloqueo lateral derecho',
    yaw: -60,
    p: { arR:30, arL:5, afR:62, afL:-15, eR:0.5, eL:0.8,
         lfR:28, lfL:-5, kR:-18, kL:-78 } },

  // ── 14: 2:00 — Mae-geri izquierdo ─────────────────────────────────────────
  { n: 14, label: '2:00 — Geri', direction: '2:00',
    stance: 'Mae-geri (izq.)', tech: 'Patada frontal izquierda',
    yaw: -60,
    p: { arR:15, arL:15, afR:40, afL:50, eR:0.5, eL:0.5,
         lfR:0, lfL:70, kR:-10, kL:-115 } },

  // ── 15: Giro a 10:00, neko-ashi izq., bloqueo lateral izq. ────────────────
  { n: 15, label: '10:00 — Uke', direction: '10:00',
    stance: 'Neko-ashi-dachi (izq.)', tech: 'Bloqueo lateral izquierdo',
    yaw: 60,
    p: { arR:5, arL:30, afR:-15, afL:62, eR:0.8, eL:0.5,
         lfR:-5, lfL:28, kR:-78, kL:-18 } },

  // ── 16: 10:00 — Mae-geri derecho ──────────────────────────────────────────
  { n: 16, label: '10:00 — Geri', direction: '10:00',
    stance: 'Mae-geri (der.)', tech: 'Patada frontal derecha',
    yaw: 60,
    p: { arR:15, arL:15, afR:50, afL:40, eR:0.5, eL:0.5,
         lfR:70, lfL:0, kR:-115, kL:-10 } },

  // ── 17: Giro a 6:00, kokutsu izq., bloqueo lateral izq. ───────────────────
  { n: 17, label: '6:00 — Uke', direction: '6:00',
    stance: 'Kokutsu-dachi (izq.)', tech: 'Bloqueo lateral izquierdo',
    yaw: 180,
    p: { arR:5, arL:30, afR:-15, afL:55, eR:0.8, eL:0.5,
         lfR:-5, lfL:25, kR:-72, kL:-15 } },

  // ── 18: 6:00 — Seisan der., puñetazo derecho ──────────────────────────────
  { n: 18, label: '6:00 — Zuki', direction: '6:00',
    stance: 'Seisan-dachi (der.)', tech: 'Puñetazo derecho',
    yaw: 180,
    p: { arR:5, arL:5, afR:95, afL:-15, eR:0, eL:0.8,
         lfR:38, lfL:-35, kR:-42, kL:-8 } },

  // ── 19: 6:00 — Mae-geri izquierdo / salto ─────────────────────────────────
  { n: 19, label: '6:00 — Geri', direction: '6:00',
    stance: 'Mae-geri (izq.)', tech: 'Patada frontal izquierda',
    yaw: 180,
    p: { arR:15, arL:15, afR:40, afL:50, eR:0.5, eL:0.5,
         lfR:0, lfL:70, kR:-10, kL:-115 } },

  // ── 20: Giro a 12:00, shuto doble ─────────────────────────────────────────
  { n: 20, label: '12:00 — Shuto', direction: '12:00',
    stance: 'Hachiji-dachi', tech: 'Shuto doble (osae-uke)',
    yaw: 0,
    p: { arR:25, arL:20, afR:78, afL:72, eR:0.2, eL:0.2,
         kR:-5, kL:-5 } },

  // ── 21: Yame ───────────────────────────────────────────────────────────────
  { n: 21, label: 'Yame', direction: '12:00',
    stance: 'Heisoku-dachi', tech: 'Fin — saludo (rei)',
    yaw: 0,
    p: {} },
]
