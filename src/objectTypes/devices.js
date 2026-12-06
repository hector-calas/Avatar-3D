import { box, cyl, range, bool, select } from './shared.js'

// Aparatos (spec: docs/derecha/mundo/objetos.md §4): electrónica, un electrodoméstico y equipo de
// entrenamiento. Medidas contra el avatar de unos 6,4 de alto. Las pantallas «encendidas» son solo
// un color más claro: no emiten luz (la luz de un objeto queda fuera de esta fase).

const R90 = Math.PI / 2

export const DEVICES = {
  tv: {
    cat: 'devices', label: 'Televisor',
    colors: { color: ['Pantalla apagada', '#14181f'], color2: ['Carcasa', '#202024'], color3: ['Pantalla encendida', '#5f9fe8'] },
    params: {
      width: range('Ancho de la pantalla', 2, 8, 0.1, 4),
      mount: select('Montaje', ['stand', 'wall'], { stand: 'Con pie', wall: 'De pared' }, 'stand'),
      on:    bool('Encendida', true),
    },
    build: (p) => {
      const w = p.width, h = w * 0.5625, bez = 0.12, depth = p.mount === 'wall' ? 0.12 : 0.2
      const standH = p.mount === 'stand' ? 0.7 : 0
      const cy = standH + (h + 2 * bez) / 2
      const parts = [
        box([0, cy, 0], [w + 2 * bez, h + 2 * bez, depth], 'color2'),
        { ...box([0, cy, depth / 2 + 0.005], [w, h, 0.03], p.on ? 'color3' : 'color'), g: p.on ? 0.8 : 0 },
      ]
      if (p.mount === 'stand') {
        parts.push(box([0, 0.04, 0], [w * 0.35, 0.08, 0.9], 'color2'), box([0, standH / 2, -0.04], [0.25, standH, 0.18], 'color2'))
      }
      return parts
    },
    emit: (p) => (p.on ? [{ c: [0, (p.mount === 'stand' ? 0.7 : 0) + p.width * 0.28, 1.2], color: 'color3', i: 10 * p.width / 4, d: 12 }] : []),
    support: () => [],
  },

  computer: {
    cat: 'devices', label: 'Ordenador',
    colors: { color: ['Carcasa', '#b9bdc6'], color2: ['Pantalla apagada', '#14181f'], color3: ['Pantalla encendida', '#7ab4f0'] },
    params: {
      kind:  select('Tipo', ['desktop', 'laptop'], { desktop: 'Sobremesa', laptop: 'Portátil' }, 'desktop'),
      width: range('Ancho de la pantalla', 1.2, 4, 0.05, 2.2),
      on:    bool('Encendido', true),
    },
    build: (p) => {
      const W = p.width, hs = W * 0.6, screen = p.on ? 'color3' : 'color2'
      if (p.kind === 'laptop') {
        const d = W * 0.68, t = 0.26                       // fondo de la base e inclinación de la tapa
        const c = [0, 0.08 + (hs / 2) * Math.cos(t), -d / 2 - (hs / 2) * Math.sin(t)]
        return [
          box([0, 0.04, 0], [W, 0.08, d]),
          { ...box(c, [W, hs, 0.06]), rot: [-t, 0, 0] },
          { ...box([c[0], c[1], c[2] + 0.035 * Math.cos(t)], [W - 0.12, hs - 0.12, 0.02], screen), rot: [-t, 0, 0] },
          box([0, 0.085, d * 0.18], [W * 0.8, 0.02, d * 0.42], 'color2'),   // teclado
        ]
      }
      const standH = 0.5
      return [
        box([0, 0.03, -0.2], [W * 0.38, 0.06, 0.8]),                      // base del monitor
        box([0, standH / 2, -0.3], [0.2, standH, 0.14]),
        box([0, standH + hs / 2, -0.25], [W, hs, 0.1]),                    // monitor
        box([0, standH + hs / 2, -0.195], [W - 0.14, hs - 0.14, 0.02], screen),
        box([0, 0.03, 0.75], [W * 0.75, 0.06, 0.5], 'color'),               // teclado
      ]
    },
    support: () => [],
  },

  lamp: {
    cat: 'devices', label: 'Lámpara',
    colors: { color: ['Pantalla', '#f3e3b5'], color2: ['Pie', '#2a2a2d'] },
    params: {
      height: range('Alto', 1, 9, 0.1, 6),
      shadeW: range('Ancho de la pantalla', 0.6, 3, 0.05, 1.8),
      shadeH: range('Alto de la pantalla', 0.4, 2, 0.05, 1.1),
      on:     bool('Encendida', true),
      power:  range('Potencia de la luz', 0.2, 3, 0.05, 1, { showIf: { on: ['true'] } }),
    },
    build: (p) => {
      const H = p.height, sh = Math.min(p.shadeH, H * 0.5)
      return [
        cyl([0, 0.06, 0], [Math.max(0.6, p.shadeW * 0.5), 0.12, Math.max(0.6, p.shadeW * 0.5)], 'color2'),
        cyl([0, (H - sh) / 2 + 0.06, 0], [0.1, H - sh, 0.1], 'color2'),
        { ...cyl([0, H - sh / 2, 0], [p.shadeW, sh, p.shadeW], 'color', 0.62), g: p.on ? 0.9 : 0 },     // pantalla troncocónica
      ]
    },
    emit: (p) => (p.on ? [{ c: [0, p.height - Math.min(p.shadeH, p.height * 0.5) / 2, 0], color: '#ffd9a0', i: 55 * p.power, d: 24 }] : []),
    support: () => [],
  },

  radio: {
    cat: 'devices', label: 'Radio',
    colors: { color: ['Caja', '#7a4b2a'], color2: ['Altavoz', '#2b2724'], color3: ['Mandos', '#d8c690'] },
    params: {
      width:   range('Ancho', 0.8, 3.5, 0.05, 1.8),
      antenna: bool('Con antena', true),
    },
    build: (p) => {
      const w = p.width, h = w * 0.6, d = w * 0.36
      const parts = [
        box([0, h / 2, 0], [w, h, d]),
        box([-w * 0.18, h / 2, d / 2 + 0.01], [w * 0.5, h * 0.7, 0.03], 'color2'),           // rejilla del altavoz
        { ...cyl([w * 0.3, h * 0.66, d / 2 + 0.03], [w * 0.16, 0.06, w * 0.16], 'color3'), rot: [R90, 0, 0] },
        { ...cyl([w * 0.3, h * 0.3, d / 2 + 0.03], [w * 0.16, 0.06, w * 0.16], 'color3'), rot: [R90, 0, 0] },
      ]
      if (p.antenna) parts.push({ ...cyl([-w * 0.32, h + w * 0.34, -d * 0.2], [0.04, w * 0.78, 0.04], 'color2'), rot: [0, 0, 0.45] })
      return parts
    },
    support: () => [],
  },

  makiwara: {
    cat: 'devices', label: 'Makiwara',
    colors: { color: ['Poste', '#8a6a3f'], color2: ['Almohadilla', '#c8b27a'], color3: ['Base', '#6f6f6f'] },
    params: {
      height: range('Alto', 3, 8, 0.1, 5.5),
      width:  range('Grosor', 0.4, 1.2, 0.05, 0.7),
    },
    // poste de madera con una almohadilla de cuerda a la altura del golpe, sobre una base
    build: (p) => {
      const H = p.height, w = p.width
      return [
        box([0, 0.06, 0], [w * 2.6, 0.12, 1.8], 'color3'),
        box([0, H / 2 + 0.12, 0], [w, H, w * 0.62]),
        box([0, H * 0.62, w * 0.36], [w * 0.95, H * 0.24, w * 0.14], 'color2'),
      ]
    },
    support: () => [],
  },

  bag: {
    cat: 'devices', label: 'Saco de boxeo',
    colors: { color: ['Saco', '#a02f2f'], color2: ['Estructura', '#3a3a3d'] },
    params: {
      mount:  select('Montaje', ['hung', 'stand'], { hung: 'Colgado', stand: 'Con base' }, 'hung'),
      height: range('Alto del soporte', 5, 9, 0.1, 7, { showIf: { mount: ['hung'] } }),
      bagH:   range('Alto del saco', 2, 4.5, 0.1, 3),
      radius: range('Radio del saco', 0.4, 1.1, 0.05, 0.6),
    },
    build: (p) => {
      const r = p.radius, bh = p.bagH
      if (p.mount === 'stand') {
        return [
          cyl([0, 0.15, 0], [r * 3, 0.3, r * 3], 'color2'),
          cyl([0, 0.3 + bh / 2 + 0.6, 0], [2 * r, bh, 2 * r]),
        ]
      }
      const H = p.height, span = r * 2 + 3, chainL = Math.max(0.2, H - 0.1 - bh - 1.2)   // el saco cuelga a ~1,2 del suelo
      const top = H - 0.1 - chainL
      return [
        box([-span / 2, H / 2, 0], [0.22, H, 0.22], 'color2'), box([span / 2, H / 2, 0], [0.22, H, 0.22], 'color2'),
        box([0, H, 0], [span + 0.22, 0.22, 0.22], 'color2'),
        cyl([0, H - 0.1 - chainL / 2, 0], [0.06, chainL, 0.06], 'color2'),
        cyl([0, top - bh / 2, 0], [2 * r, bh, 2 * r]),
      ]
    },
    support: () => [],
  },
}
