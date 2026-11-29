// Baile de salsa — 7 movimientos básicos
// Cada movimiento: 8 pasos (8 tiempos musicales), se ejecuta en bucle
// Tempo típico: 150-200 BPM → 1 beat ≈ 300-400 ms
//
// p: parámetros para applyPose()
//   arR/L  levantar brazo (0–160°)      afR/L  adelantar brazo (-20–130°)
//   eR/L   doblar codo (0–1)             lfR/L  adelantar pierna (-50–160°)
//   abdR/L apertura lateral (0–90°)      kR/L   doblar rodilla (0–(-150)°)
// yaw: giro del cuerpo (°)  — 0=frente cámara, -90=derecha(3:00), +90=izquierda(9:00)

export const SALSA_MOVES = [

  // ── 1: Básico adelante-atrás ────────────────────────────────────────────────
  // Tiempo 1-2-3 (izq. adelante) · pausa 4 · Tiempo 5-6-7 (der. atrás) · pausa 8
  {
    id: 'basico', label: 'Básico', desc: 'Adelante-atrás · 1-2-3 · 5-6-7',
    steps: [
      // 1 — izq. adelante, cadera derecha sube
      { b:1, yaw:-6, p:{ arR:32,arL:24,afR:28,afL:20,eR:0.35,eL:0.30,
          lfR:-3,lfL:20,abdR:12,abdL:4,kR:-3,kL:-18 }},
      // 2 — transferencia de peso
      { b:2, yaw:-3, p:{ arR:30,arL:26,afR:26,afL:22,eR:0.33,eL:0.31,
          lfR:-2,lfL:8,abdR:8,abdL:7,kR:-3,kL:-9 }},
      // 3 — cierra
      { b:3, yaw:0, p:{ arR:28,arL:28,afR:24,afL:24,eR:0.32,eL:0.32,
          lfR:0,lfL:0,abdR:7,abdL:8,kR:-4,kL:-4 }},
      // 4 — pausa, acento de cadera izquierda
      { b:4, yaw:2, p:{ arR:27,arL:29,afR:23,afL:25,eR:0.31,eL:0.33,
          lfR:0,lfL:0,abdR:6,abdL:10,kR:-4,kL:-4 }},
      // 5 — der. atrás, cadera izquierda sube
      { b:5, yaw:7, p:{ arR:24,arL:32,afR:20,afL:28,eR:0.30,eL:0.35,
          lfR:-18,lfL:3,abdR:4,abdL:12,kR:-15,kL:-3 }},
      // 6 — transferencia de peso
      { b:6, yaw:3, p:{ arR:26,arL:30,afR:22,afL:26,eR:0.31,eL:0.33,
          lfR:-7,lfL:2,abdR:7,abdL:8,kR:-7,kL:-3 }},
      // 7 — cierra
      { b:7, yaw:0, p:{ arR:28,arL:28,afR:24,afL:24,eR:0.32,eL:0.32,
          lfR:0,lfL:0,abdR:8,abdL:7,kR:-4,kL:-4 }},
      // 8 — pausa, acento de cadera derecha
      { b:8, yaw:-2, p:{ arR:29,arL:27,afR:25,afL:23,eR:0.33,eL:0.31,
          lfR:0,lfL:0,abdR:10,abdL:6,kR:-4,kL:-4 }},
    ],
  },

  // ── 2: Lateral derecha-izquierda ────────────────────────────────────────────
  {
    id: 'lateral', label: 'Lateral', desc: 'Paso lateral derecha-izquierda',
    steps: [
      // 1 — paso a la izquierda
      { b:1, yaw:-5, p:{ arR:30,arL:22,afR:26,afL:18,eR:0.35,eL:0.28,
          lfR:0,lfL:5,abdR:14,abdL:22,kR:-8,kL:-16 }},
      // 2 — cierra pie derecho
      { b:2, yaw:-2, p:{ arR:28,arL:25,afR:24,afL:21,eR:0.32,eL:0.30,
          lfR:0,lfL:2,abdR:9,abdL:12,kR:-5,kL:-9 }},
      // 3 — cierra (pies juntos)
      { b:3, yaw:0, p:{ arR:28,arL:28,afR:22,afL:22,eR:0.32,eL:0.32,
          lfR:0,lfL:0,abdR:8,abdL:8,kR:-5,kL:-5 }},
      // 4 — pausa
      { b:4, yaw:1, p:{ arR:27,arL:29,afR:22,afL:23,eR:0.31,eL:0.33,
          lfR:0,lfL:0,abdR:7,abdL:9,kR:-5,kL:-5 }},
      // 5 — paso a la derecha
      { b:5, yaw:5, p:{ arR:22,arL:30,afR:18,afL:26,eR:0.28,eL:0.35,
          lfR:5,lfL:0,abdR:22,abdL:14,kR:-16,kL:-8 }},
      // 6 — cierra pie izquierdo
      { b:6, yaw:2, p:{ arR:25,arL:28,afR:21,afL:24,eR:0.30,eL:0.32,
          lfR:2,lfL:0,abdR:12,abdL:9,kR:-9,kL:-5 }},
      // 7 — cierra
      { b:7, yaw:0, p:{ arR:28,arL:28,afR:22,afL:22,eR:0.32,eL:0.32,
          lfR:0,lfL:0,abdR:8,abdL:8,kR:-5,kL:-5 }},
      // 8 — pausa
      { b:8, yaw:-1, p:{ arR:29,arL:27,afR:23,afL:22,eR:0.33,eL:0.31,
          lfR:0,lfL:0,abdR:9,abdL:7,kR:-5,kL:-5 }},
    ],
  },

  // ── 3: Cumbia / Paso caminado ───────────────────────────────────────────────
  // Pies alternados al frente, brazos opuestos (óptica de caminar en círculo)
  {
    id: 'cumbia', label: 'Cumbia', desc: 'Paso caminado — pies alternados al frente',
    steps: [
      // 1 — izq. adelante, brazo der. adelanta
      { b:1, yaw:-8, p:{ arR:35,arL:20,afR:40,afL:15,eR:0.42,eL:0.28,
          lfR:-5,lfL:32,abdR:8,abdL:4,kR:-5,kL:-26 }},
      // 2 — peso en centro
      { b:2, yaw:-4, p:{ arR:30,arL:24,afR:30,afL:18,eR:0.37,eL:0.30,
          lfR:-3,lfL:14,abdR:7,abdL:5,kR:-4,kL:-12 }},
      // 3 — der. adelante, brazo izq. adelanta
      { b:3, yaw:8, p:{ arR:20,arL:35,afR:15,afL:40,eR:0.28,eL:0.42,
          lfR:32,lfL:-5,abdR:4,abdL:8,kR:-26,kL:-5 }},
      // 4 — peso en centro
      { b:4, yaw:4, p:{ arR:24,arL:30,afR:18,afL:30,eR:0.30,eL:0.37,
          lfR:14,lfL:-3,abdR:5,abdL:7,kR:-12,kL:-4 }},
      // 5-8: mismo patrón (2.ª frase)
      { b:5, yaw:-8, p:{ arR:35,arL:20,afR:40,afL:15,eR:0.42,eL:0.28,
          lfR:-5,lfL:32,abdR:8,abdL:4,kR:-5,kL:-26 }},
      { b:6, yaw:-4, p:{ arR:30,arL:24,afR:30,afL:18,eR:0.37,eL:0.30,
          lfR:-3,lfL:14,abdR:7,abdL:5,kR:-4,kL:-12 }},
      { b:7, yaw:8, p:{ arR:20,arL:35,afR:15,afL:40,eR:0.28,eL:0.42,
          lfR:32,lfL:-5,abdR:4,abdL:8,kR:-26,kL:-5 }},
      { b:8, yaw:4, p:{ arR:24,arL:30,afR:18,afL:30,eR:0.30,eL:0.37,
          lfR:14,lfL:-3,abdR:5,abdL:7,kR:-12,kL:-4 }},
    ],
  },

  // ── 4: Ondulación de cadera ─────────────────────────────────────────────────
  // Círculo de cadera — derecha → atrás → izquierda → frente (× 2)
  {
    id: 'ondulacion', label: 'Ondulación', desc: 'Círculo de cadera — 2 ciclos completos',
    steps: [
      // 1 — cadera → derecha
      { b:1, yaw:-8, p:{ arR:28,arL:28,afR:22,afL:22,eR:0.32,eL:0.32,
          lfR:3,lfL:-3,abdR:22,abdL:5,kR:-16,kL:-5 }},
      // 2 — cadera → atrás-derecha
      { b:2, yaw:-4, p:{ arR:28,arL:28,afR:20,afL:20,eR:0.30,eL:0.30,
          lfR:-5,lfL:-5,abdR:16,abdL:5,kR:-12,kL:-12 }},
      // 3 — cadera → izquierda
      { b:3, yaw:8, p:{ arR:28,arL:28,afR:22,afL:22,eR:0.32,eL:0.32,
          lfR:-3,lfL:3,abdR:5,abdL:22,kR:-5,kL:-16 }},
      // 4 — cadera → atrás-izquierda
      { b:4, yaw:4, p:{ arR:28,arL:28,afR:20,afL:20,eR:0.30,eL:0.30,
          lfR:-5,lfL:-5,abdR:5,abdL:16,kR:-12,kL:-12 }},
      // 5-8: 2.° ciclo
      { b:5, yaw:-8, p:{ arR:28,arL:28,afR:22,afL:22,eR:0.32,eL:0.32,
          lfR:3,lfL:-3,abdR:22,abdL:5,kR:-16,kL:-5 }},
      { b:6, yaw:-4, p:{ arR:28,arL:28,afR:20,afL:20,eR:0.30,eL:0.30,
          lfR:-5,lfL:-5,abdR:16,abdL:5,kR:-12,kL:-12 }},
      { b:7, yaw:8, p:{ arR:28,arL:28,afR:22,afL:22,eR:0.32,eL:0.32,
          lfR:-3,lfL:3,abdR:5,abdL:22,kR:-5,kL:-16 }},
      { b:8, yaw:4, p:{ arR:28,arL:28,afR:20,afL:20,eR:0.30,eL:0.30,
          lfR:-5,lfL:-5,abdR:5,abdL:16,kR:-12,kL:-12 }},
    ],
  },

  // ── 5: Vuelta a la derecha ──────────────────────────────────────────────────
  // Media vuelta (180°) a la derecha y regreso en 8 tiempos
  {
    id: 'vuelta_der', label: 'Vuelta ▶', desc: 'Media vuelta a la derecha (180°) y regreso',
    steps: [
      // 1 — preparación, brazo der. sube
      { b:1, yaw:0, p:{ arR:50,arL:22,afR:25,afL:20,eR:0.50,eL:0.30,
          lfR:0,lfL:5,abdR:5,abdL:5,kR:-5,kL:-8 }},
      // 2 — giro 45°
      { b:2, yaw:-45, p:{ arR:65,arL:18,afR:18,afL:15,eR:0.55,eL:0.25,
          lfR:5,lfL:2,abdR:5,abdL:5,kR:-8,kL:-5 }},
      // 3 — giro 90°
      { b:3, yaw:-90, p:{ arR:70,arL:16,afR:12,afL:12,eR:0.58,eL:0.22,
          lfR:5,lfL:0,abdR:5,abdL:5,kR:-8,kL:-5 }},
      // 4 — giro 135°
      { b:4, yaw:-135, p:{ arR:65,arL:18,afR:10,afL:14,eR:0.55,eL:0.25,
          lfR:4,lfL:0,abdR:5,abdL:5,kR:-7,kL:-5 }},
      // 5 — 180° (de espaldas)
      { b:5, yaw:-178, p:{ arR:50,arL:22,afR:15,afL:18,eR:0.50,eL:0.30,
          lfR:0,lfL:0,abdR:5,abdL:5,kR:-5,kL:-5 }},
      // 6 — regreso 90°
      { b:6, yaw:-90, p:{ arR:60,arL:20,afR:18,afL:16,eR:0.52,eL:0.28,
          lfR:0,lfL:4,abdR:5,abdL:5,kR:-5,kL:-7 }},
      // 7 — regreso 30°
      { b:7, yaw:-25, p:{ arR:38,arL:22,afR:24,afL:20,eR:0.40,eL:0.30,
          lfR:0,lfL:3,abdR:6,abdL:6,kR:-5,kL:-5 }},
      // 8 — aterrizaje al frente
      { b:8, yaw:0, p:{ arR:28,arL:26,afR:24,afL:22,eR:0.33,eL:0.31,
          lfR:0,lfL:0,abdR:7,abdL:7,kR:-5,kL:-5 }},
    ],
  },

  // ── 6: Vuelta a la izquierda ────────────────────────────────────────────────
  // Espejo exacto de la vuelta derecha
  {
    id: 'vuelta_izq', label: 'Vuelta ◀', desc: 'Media vuelta a la izquierda (180°) y regreso',
    steps: [
      { b:1, yaw:0, p:{ arR:22,arL:50,afR:20,afL:25,eR:0.30,eL:0.50,
          lfR:5,lfL:0,abdR:5,abdL:5,kR:-8,kL:-5 }},
      { b:2, yaw:45, p:{ arR:18,arL:65,afR:15,afL:18,eR:0.25,eL:0.55,
          lfR:2,lfL:5,abdR:5,abdL:5,kR:-5,kL:-8 }},
      { b:3, yaw:90, p:{ arR:16,arL:70,afR:12,afL:12,eR:0.22,eL:0.58,
          lfR:0,lfL:5,abdR:5,abdL:5,kR:-5,kL:-8 }},
      { b:4, yaw:135, p:{ arR:18,arL:65,afR:14,afL:10,eR:0.25,eL:0.55,
          lfR:0,lfL:4,abdR:5,abdL:5,kR:-5,kL:-7 }},
      { b:5, yaw:178, p:{ arR:22,arL:50,afR:18,afL:15,eR:0.30,eL:0.50,
          lfR:0,lfL:0,abdR:5,abdL:5,kR:-5,kL:-5 }},
      { b:6, yaw:90, p:{ arR:20,arL:60,afR:16,afL:18,eR:0.28,eL:0.52,
          lfR:4,lfL:0,abdR:5,abdL:5,kR:-7,kL:-5 }},
      { b:7, yaw:25, p:{ arR:22,arL:38,afR:20,afL:24,eR:0.30,eL:0.40,
          lfR:3,lfL:0,abdR:6,abdL:6,kR:-5,kL:-5 }},
      { b:8, yaw:0, p:{ arR:26,arL:28,afR:22,afL:24,eR:0.31,eL:0.33,
          lfR:0,lfL:0,abdR:7,abdL:7,kR:-5,kL:-5 }},
    ],
  },

  // ── 7: Dile que no ──────────────────────────────────────────────────────────
  // Paso lateral con cruce (cross-body step)
  {
    id: 'dile_no', label: 'Dile que no', desc: 'Paso lateral con cruce — 8 tiempos',
    steps: [
      // 1 — abre a la derecha
      { b:1, yaw:-15, p:{ arR:35,arL:22,afR:35,afL:20,eR:0.42,eL:0.30,
          lfR:5,lfL:-3,abdR:18,abdL:8,kR:-14,kL:-5 }},
      // 2 — peso
      { b:2, yaw:-8, p:{ arR:30,arL:25,afR:28,afL:22,eR:0.37,eL:0.31,
          lfR:3,lfL:0,abdR:14,abdL:7,kR:-10,kL:-4 }},
      // 3 — cruza
      { b:3, yaw:0, p:{ arR:26,arL:28,afR:24,afL:26,eR:0.33,eL:0.34,
          lfR:0,lfL:5,abdR:8,abdL:12,kR:-5,kL:-9 }},
      // 4 — pausa/pivot
      { b:4, yaw:8, p:{ arR:24,arL:30,afR:22,afL:28,eR:0.31,eL:0.36,
          lfR:0,lfL:5,abdR:6,abdL:14,kR:-5,kL:-10 }},
      // 5 — abre a la izquierda
      { b:5, yaw:15, p:{ arR:22,arL:35,afR:20,afL:35,eR:0.30,eL:0.42,
          lfR:-3,lfL:5,abdR:8,abdL:18,kR:-5,kL:-14 }},
      // 6 — peso
      { b:6, yaw:8, p:{ arR:25,arL:30,afR:22,afL:28,eR:0.31,eL:0.37,
          lfR:0,lfL:3,abdR:7,abdL:14,kR:-4,kL:-10 }},
      // 7 — cierra
      { b:7, yaw:0, p:{ arR:28,arL:26,afR:26,afL:24,eR:0.34,eL:0.33,
          lfR:5,lfL:0,abdR:12,abdL:8,kR:-9,kL:-5 }},
      // 8 — pausa
      { b:8, yaw:-5, p:{ arR:30,arL:24,afR:28,afL:22,eR:0.36,eL:0.31,
          lfR:5,lfL:0,abdR:14,abdL:6,kR:-10,kL:-5 }},
    ],
  },
]
