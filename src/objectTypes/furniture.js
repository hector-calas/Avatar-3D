import { box, cyl, range, bool, select, seat } from './shared.js'

// Muebles (spec: docs/derecha/mundo/objetos.md §4). Medidas contra el avatar de unos 6,4 de alto:
// asiento a la altura de la rodilla (≈ 1,4) y tablero de la mesa a la cadera (≈ 2,9).

export const FURNITURE = {
  chair: {
    cat: 'furniture', label: 'Silla',
    colors: { color: ['Madera', '#8a6a3f'], color2: ['Patas', '#3b2f25'] },
    params: {
      height: range('Altura del asiento', 0.8, 2.4, 0.05, 1.4),
      width:  range('Ancho', 1, 3, 0.05, 1.7),
      backH:  range('Alto del respaldo', 0.8, 3.5, 0.05, 2),
      legs:   select('Patas', ['four', 'pedestal'], { four: 'Cuatro', pedestal: 'Pedestal' }, 'four'),
    },
    build: (p) => {
      const t = 0.18, w = p.width, h = p.height
      const parts = [box([0, h - t / 2, 0], [w, t, w]), box([0, h + p.backH / 2, -w / 2 + 0.07], [w, p.backH, 0.14])]
      if (p.legs === 'four') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box([sx * (w / 2 - 0.15), (h - t) / 2, sz * (w / 2 - 0.15)], [0.18, h - t, 0.18], 'color2'))
      } else {
        parts.push(cyl([0, (h - t) / 2, 0], [0.3, h - t, 0.3], 'color2'), cyl([0, 0.06, 0], [w * 0.85, 0.12, w * 0.85], 'color2'))
      }
      return parts
    },
    support: (p) => [seat([p.width, p.width], p.height)],
  },

  table: {
    cat: 'furniture', label: 'Mesa',
    colors: { color: ['Tablero', '#9a7a4a'], color2: ['Patas', '#3b2f25'] },
    params: {
      length: range('Largo', 2, 12, 0.1, 5),
      width:  range('Ancho', 1.5, 6, 0.1, 3),
      height: range('Altura', 1.5, 4, 0.05, 2.9),
      topT:   range('Grosor del tablero', 0.1, 0.6, 0.05, 0.25),
      legs:   select('Patas', ['four', 'pedestal', 'block'], { four: 'Cuatro', pedestal: 'Pedestal', block: 'Bloque' }, 'four'),
    },
    build: (p) => {
      const h = p.height, t = p.topT, hl = h - t
      const parts = [box([0, h - t / 2, 0], [p.length, t, p.width])]
      if (p.legs === 'four') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box([sx * (p.length / 2 - 0.3), hl / 2, sz * (p.width / 2 - 0.3)], [0.26, hl, 0.26], 'color2'))
      } else if (p.legs === 'pedestal') {
        parts.push(cyl([0, hl / 2, 0], [0.7, hl, 0.7], 'color2'), cyl([0, 0.08, 0], [Math.min(p.length, p.width) * 0.6, 0.16, Math.min(p.length, p.width) * 0.6], 'color2'))
      } else parts.push(box([0, hl / 2, 0], [p.length * 0.6, hl, p.width * 0.6], 'color2'))
      return parts
    },
    support: (p) => [seat([p.length, p.width], p.height, [0, 0], 'stand')],
  },

  bench: {
    cat: 'furniture', label: 'Banco',
    colors: { color: ['Asiento', '#8a6a3f'], color2: ['Patas', '#3b2f25'] },
    params: {
      length: range('Largo', 2.5, 10, 0.1, 5),
      depth:  range('Fondo', 1, 3, 0.05, 1.6),
      height: range('Altura del asiento', 0.8, 2.4, 0.05, 1.4),
      back:   bool('Con respaldo', false),
      backH:  range('Alto del respaldo', 0.8, 3, 0.05, 1.8, { showIf: { back: ['true'] } }),
    },
    build: (p) => {
      const t = 0.18                                   // grosor del asiento
      const parts = [box([0, p.height - t / 2, 0], [p.length, t, p.depth])]
      for (const sx of [-1, 1]) {                      // dos costados macizos en lugar de cuatro patas
        parts.push(box([sx * (p.length / 2 - 0.25), (p.height - t) / 2, 0], [0.3, p.height - t, p.depth * 0.85], 'color2'))
      }
      if (p.back) parts.push(box([0, p.height + p.backH / 2, -p.depth / 2 + 0.1], [p.length, p.backH, 0.2]))
      return parts
    },
    support: (p) => [seat([p.length, p.depth], p.height)],
  },

  sofa: {
    cat: 'furniture', label: 'Sofá',
    colors: { color: ['Tapizado', '#6a7f9a'], color2: ['Armazón', '#4b5a70'] },
    params: {
      seats:  range('Plazas', 1, 3, 1, 2),
      height: range('Altura del asiento', 0.8, 2, 0.05, 1.3),
      backH:  range('Alto del respaldo', 1, 3, 0.05, 1.9),
      arms:   bool('Con brazos', true),
    },
    build: (p) => {
      const inner = p.seats * 2.2, D = 2.4, h = p.height, hb = h - 0.45, arm = p.arms ? 0.5 : 0
      const W = inner + 2 * arm, backD = 0.6
      const parts = [
        box([0, hb / 2, 0], [W, hb, D], 'color2'),                                           // base
        box([0, (hb + h + p.backH) / 2, -D / 2 + backD / 2], [W, h + p.backH - hb, backD]),    // respaldo
      ]
      for (let i = 0; i < p.seats; i++) {                                                    // cojines del asiento
        parts.push(box([-inner / 2 + 1.1 + i * 2.2, hb + 0.225, backD / 2], [2.15, 0.45, D - backD], 'color'))
      }
      if (p.arms) for (const sx of [-1, 1]) parts.push(box([sx * (W / 2 - arm / 2), (hb + h + 0.55) / 2, 0], [arm, h + 0.55 - hb, D]))
      return parts
    },
    support: (p) => [seat([p.seats * 2.2, 1.8], p.height, [0, 0.3])],
  },

  bed: {
    cat: 'furniture', label: 'Cama',
    colors: { color: ['Colchón', '#d9d4c8'], color2: ['Armazón', '#6b4f33'] },
    params: {
      width:  range('Ancho', 2, 6, 0.1, 3.5),
      length: range('Largo', 4, 10, 0.1, 7),
      height: range('Altura del colchón', 0.6, 2, 0.05, 1.2),
      head:   bool('Con cabecero', true),
      headH:  range('Alto del cabecero', 1, 4, 0.05, 2.5, { showIf: { head: ['true'] } }),
    },
    build: (p) => {
      const w = p.width, l = p.length, h = p.height
      const parts = [
        box([0, h * 0.25, 0], [w, h * 0.5, l], 'color2'),                                    // armazón
        box([0, h * 0.75, 0], [w - 0.2, h * 0.5, l - 0.2], 'color'),                          // colchón
        box([0, h + 0.14, -l / 2 + 0.95], [w * 0.7, 0.28, 1.1], 'color'),                    // almohada
      ]
      if (p.head) parts.push(box([0, p.headH / 2, -l / 2 + 0.125], [w, p.headH, 0.25], 'color2'))
      return parts
    },
    support: (p) => [seat([p.width, p.length], p.height)],
  },

  shelf: {
    cat: 'furniture', label: 'Estantería',
    colors: { color: ['Madera', '#8a6a3f'] },
    params: {
      height: range('Alto', 2, 10, 0.1, 6),
      width:  range('Ancho', 2, 8, 0.1, 4),
      depth:  range('Fondo', 0.6, 2, 0.05, 1.2),
      boards: range('Baldas (con la base y la tapa)', 2, 8, 1, 4),
    },
    build: (p) => {
      const H = p.height, W = p.width, D = p.depth, t = 0.14
      const parts = [
        box([-W / 2 + t / 2, H / 2, 0], [t, H, D]), box([W / 2 - t / 2, H / 2, 0], [t, H, D]),
        box([0, H / 2, -D / 2 + 0.04], [W - 2 * t, H, 0.08]),                                   // fondo
      ]
      for (let k = 0; k < p.boards; k++) parts.push(box([0, t / 2 + (H - t) * k / (p.boards - 1), 0], [W - 2 * t, t, D]))
      return parts
    },
    support: () => [],
  },
}
