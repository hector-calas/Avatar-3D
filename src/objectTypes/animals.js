import { cyl, ball, cone, range, bool, select, scaled } from './shared.js'

// Animales estáticos (spec: docs/derecha/mundo/objetos.md §4): formas estilizadas de elipsoides, cilindros y
// conos, en una pose fija. Miran hacia +z (hacia el espectador con giro 0). Las medidas son las del
// parámetro `size` = 1; cada tipo ya trae un `size` por defecto proporcionado al avatar (6,4 de alto).
// Sin esqueleto: para animarlos haría falta darles articulaciones (ver la spec).

const R90 = Math.PI / 2
const SIZE = (def) => range('Tamaño', 0.4, 2.5, 0.05, def)
const eyes = (x, y, z, r, role) => [-1, 1].map((s) => ball([x * s, y, z], [r, r, r], role))

/** Cabeza de perro o gato: cráneo, hocico, nariz, ojos y orejas, alrededor del centro H. */
function dogHead(H, sn, ears) {
  const [x, y, z] = H
  const parts = [
    ball(H, [0.5, 0.46, 0.55]),
    ball([x, y - 0.1, z + 0.32 * sn], [0.28, 0.24, 0.42 * sn], 'color2'),
    ball([x, y - 0.07, z + 0.32 * sn + 0.2 * sn], [0.13, 0.1, 0.1], 'color3'),
    ...eyes(0.14, y + 0.08, z + 0.235, 0.07, 'color3'),
  ]
  if (ears === 'erect') for (const s of [-1, 1]) parts.push(cone([x + s * 0.17, y + 0.4, z - 0.08], [0.2, 0.4, 0.16]))
  else for (const s of [-1, 1]) parts.push(ball([x + s * 0.27, y + 0.02, z - 0.1], [0.12, 0.36, 0.24], 'color2'))
  return parts
}

export const ANIMALS = {
  dog: {
    cat: 'animals', label: 'Perro',
    colors: { color: ['Pelaje', '#b9854f'], color2: ['Hocico y orejas', '#7a5530'], color3: ['Nariz y ojos', '#1d1d1f'] },
    params: {
      size:  SIZE(1.4),
      pose:  select('Pose', ['stand', 'sit'], { stand: 'De pie', sit: 'Sentado' }, 'stand'),
      snout: range('Largo del hocico', 0.5, 2, 0.05, 1),
      ears:  select('Orejas', ['drop', 'erect'], { drop: 'Caídas', erect: 'Erguidas' }, 'drop'),
      tail:  bool('Con cola', true),
    },
    build: (p) => {
      const parts = []
      if (p.pose === 'sit') {
        parts.push(
          ball([0, 0.55, -0.3], [0.9, 0.95, 1.05]), { ...ball([0, 1.05, 0.15], [0.78, 1.4, 0.75]), rot: [0.15, 0, 0] }, ball([0, 0.95, 0.35], [0.7, 0.9, 0.6]),
          { ...ball([0, 1.6, 0.35], [0.4, 0.6, 0.42]), rot: [0.25, 0, 0] },
        )
        for (const s of [-1, 1]) parts.push(cyl([s * 0.24, 0.55, 0.5], [0.2, 1.1, 0.2], 'color', 0.85), ball([s * 0.24, 0.07, 0.57], [0.24, 0.14, 0.34]), ball([s * 0.32, 0.07, 0.2], [0.26, 0.14, 0.55]))
        if (p.tail) parts.push({ ...cyl([0, 0.08, -0.95], [0.14, 0.9, 0.14], 'color', 0.6), rot: [R90, 0, 0] })
        parts.push(...dogHead([0, 1.9, 0.5], p.snout, p.ears))
      } else {
        parts.push(ball([0, 1.05, 0.5], [0.86, 0.9, 0.9]), ball([0, 1.0, -0.05], [0.8, 0.78, 1.0]), ball([0, 1.0, -0.55], [0.8, 0.8, 0.85]))
        for (const s of [-1, 1]) for (const z of [0.55, -0.6]) parts.push(cyl([s * 0.27, 0.4, z], [0.2, 0.8, 0.2], 'color', 0.85), ball([s * 0.27, 0.06, z + 0.07], [0.24, 0.12, 0.34]))
        parts.push({ ...ball([0, 1.4, 0.95], [0.42, 0.7, 0.45]), rot: [0.5, 0, 0] })
        if (p.tail) parts.push({ ...cyl([0, 1.32, -1.27], [0.1, 0.7, 0.1], 'color', 0.6), rot: [-0.9, 0, 0] })
        parts.push(...dogHead([0, 1.62, 1.2], p.snout, p.ears))
      }
      return scaled(parts, p.size)
    },
    support: () => [],
  },

  cat: {
    cat: 'animals', label: 'Gato',
    colors: { color: ['Pelaje', '#8a8a8f'], color2: ['Patas y orejas', '#5d5d62'], color3: ['Ojos', '#3aa65a'] },
    params: {
      size: SIZE(1),
      pose: select('Pose', ['sit', 'stand'], { sit: 'Sentado', stand: 'De pie' }, 'sit'),
      tail: range('Largo de la cola', 0.4, 1.6, 0.05, 1),
    },
    build: (p) => {
      const tl = p.tail, sit = p.pose === 'sit', parts = []
      const H = sit ? [0, 1.2, 0.18] : [0, 1.0, 0.85]
      if (sit) {
        parts.push(ball([0, 0.32, -0.1], [0.8, 0.6, 0.85]), { ...ball([0, 0.62, 0.05], [0.62, 1.0, 0.62]), rot: [0.12, 0, 0] })
        for (const s of [-1, 1]) parts.push(cyl([s * 0.13, 0.38, 0.3], [0.14, 0.76, 0.14], 'color2', 0.9), ball([s * 0.13, 0.05, 0.37], [0.17, 0.1, 0.25], 'color2'))
        parts.push({ ...cyl([0.2, 0.07, -0.6 - 0.15 * (tl - 1)], [0.09, 0.9 * tl, 0.09], 'color', 0.8), rot: [R90, 0, 0] })
      } else {
        parts.push(ball([0, 0.7, 0], [0.5, 0.5, 1.3]), ball([0, 0.75, 0.35], [0.55, 0.58, 0.6]), { ...ball([0, 0.88, 0.65], [0.3, 0.4, 0.3]), rot: [0.5, 0, 0] })
        for (const s of [-1, 1]) for (const z of [0.4, -0.4]) parts.push(cyl([s * 0.17, 0.25, z], [0.13, 0.5, 0.13], 'color2', 0.9), ball([s * 0.17, 0.04, z + 0.05], [0.16, 0.08, 0.24], 'color2'))
        parts.push({ ...cyl([0, 0.78 + 0.4 * tl, -0.62 - 0.22 * tl], [0.09, 0.9 * tl, 0.09], 'color', 0.8), rot: [-0.5, 0, 0] })
      }
      const [x, y, z] = H
      parts.push(
        ball(H, [0.5, 0.42, 0.42]), ball([x, y - 0.05, z + 0.21], [0.08, 0.06, 0.06], 'color2'),
        ...eyes(0.11, y + 0.04, z + 0.19, 0.07, 'color3'),
        ...[-1, 1].map((s) => cone([x + s * 0.16, y + 0.27, z - 0.02], [0.16, 0.24, 0.1], 'color2')),
      )
      return scaled(parts, p.size)
    },
    support: () => [],
  },

  bird: {
    cat: 'animals', label: 'Pájaro',
    colors: { color: ['Plumaje', '#4a7fc4'], color2: ['Alas, cola y ojos', '#26406f'], color3: ['Pico y patas', '#e0a53a'] },
    params: {
      size: SIZE(1),
      beak: range('Largo del pico', 0.5, 2, 0.05, 1),
      tail: range('Largo de la cola', 0.5, 2.5, 0.05, 1),
    },
    build: (p) => {
      const parts = [
        { ...ball([0, 0.55, 0], [0.5, 0.5, 0.75]), rot: [-0.3, 0, 0] },
        ball([0, 0.92, 0.28], [0.3, 0.3, 0.3]),
        { ...cone([0, 0.9, 0.43 + 0.1 * p.beak], [0.09, 0.2 * p.beak, 0.09], 'color3'), rot: [R90, 0, 0] },
        { ...ball([0, 0.5, -0.45 - 0.1 * p.tail], [0.18, 0.08, 0.4 * p.tail], 'color2'), rot: [-0.3, 0, 0] },
        ...eyes(0.1, 0.96, 0.38, 0.045, 'color2'),
      ]
      for (const s of [-1, 1]) parts.push({ ...ball([s * 0.26, 0.55, -0.05], [0.1, 0.38, 0.62], 'color2'), rot: [-0.3, 0, 0] }, cyl([s * 0.09, 0.15, 0.02], [0.035, 0.3, 0.035], 'color3'), ball([s * 0.09, 0.02, 0.07], [0.09, 0.04, 0.16], 'color3'))
      return scaled(parts, p.size)
    },
    support: () => [],
  },

  rabbit: {
    cat: 'animals', label: 'Conejo',
    colors: { color: ['Pelaje', '#cfc3b2'], color2: ['Cola y barriga', '#f5f1ea'], color3: ['Ojos y nariz', '#2a1f1f'] },
    params: {
      size: SIZE(1),
      ears: range('Largo de las orejas', 0.4, 1.4, 0.05, 0.8),
    },
    build: (p) => {
      const parts = [
        ball([0, 0.55, 0.05], [0.75, 0.75, 1.0]), ball([0, 0.5, -0.25], [0.8, 0.8, 0.8]), ball([0, 0.95, 0.5], [0.45, 0.42, 0.5]),
        ball([0, 0.52, 0.5], [0.4, 0.5, 0.3], 'color2'), ball([0, 0.6, -0.7], [0.22, 0.22, 0.22], 'color2'),
        ball([0, 0.9, 0.76], [0.09, 0.07, 0.07], 'color3'), ...eyes(0.13, 1.0, 0.68, 0.06, 'color3'),
      ]
      for (const s of [-1, 1]) {
        parts.push(
          { ...ball([s * 0.12, 1.12 + p.ears / 2, 0.38], [0.13, p.ears, 0.07]), rot: [-0.1, 0, s * 0.12] },
          ball([s * 0.28, 0.08, 0.05], [0.22, 0.14, 0.6]), cyl([s * 0.12, 0.25, 0.5], [0.1, 0.5, 0.1], 'color', 0.9), ball([s * 0.12, 0.05, 0.56], [0.14, 0.1, 0.2]),
        )
      }
      return scaled(parts, p.size)
    },
    support: () => [],
  },

  horse: {
    cat: 'animals', label: 'Caballo',
    colors: { color: ['Pelaje', '#8a5a34'], color2: ['Crin y cola', '#2a1a10'], color3: ['Ojos y cascos', '#161616'] },
    params: {
      size: range('Tamaño', 0.4, 2, 0.05, 1),
      mane: bool('Con crin', true),
    },
    build: (p) => {
      const parts = [ball([0, 3.3, 0], [1.7, 1.8, 4.2]), ball([0, 3.4, 1.0], [1.8, 2.0, 1.8]), ball([0, 3.4, -1.2], [1.8, 1.9, 1.8])]
      for (const s of [-1, 1]) for (const z of [1.4, -1.5]) parts.push(cyl([s * 0.5, 1.4, z], [0.4, 2.8, 0.4], 'color', 0.75), cyl([s * 0.5, 0.1, z], [0.46, 0.2, 0.46], 'color3'))
      parts.push(
        { ...ball([0, 4.75, 2.4], [0.9, 2.3, 1.1]), rot: [0.67, 0, 0] },
        { ...ball([0, 5.4, 3.4], [0.65, 0.7, 1.5]), rot: [0.6, 0, 0] },
        ...eyes(0.33, 5.62, 3.1, 0.09, 'color3'),
        ...[-1, 1].map((s) => cone([s * 0.2, 6.05, 3.0], [0.18, 0.4, 0.15])),
        { ...cyl([0, 3.08, -2.57], [0.22, 1.8, 0.22], 'color2', 2), rot: [-2.72, 0, 0] },
      )
      if (p.mane) for (let k = 0; k < 5; k++) { const t = k / 4; parts.push(ball([0, 4.4 + 1.4 * t, 1.2 + 1.5 * t - 0.4], [0.22, 0.6, 0.5], 'color2')) }
      return scaled(parts, p.size)
    },
    support: () => [],
  },

  turtle: {
    cat: 'animals', label: 'Tortuga',
    colors: { color: ['Caparazón', '#5f7d3a'], color2: ['Cuerpo', '#b0a064'], color3: ['Ojos', '#161616'] },
    params: {
      size:  SIZE(1),
      shell: range('Alto del caparazón', 0.4, 1.4, 0.05, 0.7),
    },
    build: (p) => {
      const h = p.shell
      const parts = [
        ball([0, h * 0.35, 0], [2.0, h * 1.6, 2.4]), ball([0, 0.16, 0], [1.8, 0.3, 2.1], 'color2'),
        ball([0, 0.32, 1.1], [0.4, 0.34, 0.45], 'color2'), ball([0, 0.34, 1.5], [0.46, 0.4, 0.55], 'color2'),
        ...eyes(0.17, 0.42, 1.72, 0.06, 'color3'), { ...cone([0, 0.18, -1.3], [0.2, 0.4, 0.2], 'color2'), rot: [-R90, 0, 0] },
      ]
      for (const s of [-1, 1]) for (const z of [0.8, -0.75]) parts.push(ball([s * 0.85, 0.14, z], [0.42, 0.3, 0.6], 'color2'))
      return scaled(parts, p.size)
    },
    support: () => [],
  },
}
