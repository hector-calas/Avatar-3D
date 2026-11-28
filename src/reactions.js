// ─────────────────────────────────────────────────────────────────────────────
// Una reacción es una secuencia de pasos. Cada paso apunta a una emoción
// (por id) con una intensidad y un tiempo de mantenimiento en ms.
//   { emotion, intensity?, hold, speak? }
// La transición entre pasos la suaviza la propia cara (muelle exponencial).
// ─────────────────────────────────────────────────────────────────────────────

export const REACTIONS = [
  {
    id: 'good-news',
    label: 'Buena noticia',
    steps: [
      { emotion: 'neutral', hold: 300 },
      { emotion: 'surprised', intensity: 0.9, hold: 650 },
      { emotion: 'happy', intensity: 1, hold: 2200, speak: true },
    ],
  },
  {
    id: 'bad-news',
    label: 'Mala noticia',
    steps: [
      { emotion: 'neutral', hold: 300 },
      { emotion: 'surprised', intensity: 0.5, hold: 450 },
      { emotion: 'sad', intensity: 1, hold: 2800 },
    ],
  },
  {
    id: 'annoyed',
    label: 'Algo te molesta',
    steps: [
      { emotion: 'disgust', intensity: 0.7, hold: 800 },
      { emotion: 'angry', intensity: 0.9, hold: 2000, speak: true },
    ],
  },
  {
    id: 'confusion',
    label: 'Confusión',
    steps: [
      { emotion: 'thinking', hold: 1500 },
      { emotion: 'surprised', intensity: 0.4, hold: 500 },
      { emotion: 'thinking', intensity: 1.1, hold: 1300 },
      { emotion: 'neutral', hold: 600 },
    ],
  },
  {
    id: 'awkward',
    label: 'Situación incómoda',
    steps: [
      { emotion: 'embarrassed', intensity: 0.8, hold: 1200 },
      { emotion: 'happy', intensity: 0.4, hold: 1000 },
      { emotion: 'embarrassed', intensity: 1, hold: 1400 },
    ],
  },
  {
    id: 'bad-joke',
    label: 'Chiste malo',
    steps: [
      { emotion: 'happy', intensity: 0.4, hold: 500 },
      { emotion: 'disgust', intensity: 0.6, hold: 700 },
      { emotion: 'contempt', intensity: 0.9, hold: 1500 },
      { emotion: 'neutral', hold: 400 },
    ],
  },
]
