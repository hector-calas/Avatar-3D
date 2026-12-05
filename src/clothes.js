// Catálogo de ropa. Cada prenda es una tabla de parámetros de sastrería; Body2.jsx construye
// copias infladas de las piezas del cuerpo (en los mismos grupos articulados) con esos números.
// El usuario puede ajustar cualquier prenda: sus cambios se guardan aparte en `garmentP[id]`.

/** Valores neutros de una prenda de arriba: sin abertura, sin botones y sin cuello. */
export const TOP_BASE = { openDepth: 0, openWidth: 0.35, buttons: 0, collarH: 0, collarFold: 0, skirtL: 0, flare: 0.5, overfold: 0, blouse: 0, trim: 0 }
const top = (label, p) => ({ label, p: { ...TOP_BASE, ...p } })

/** Prendas de la parte de arriba. `p`: valores de fábrica (claves de TOP_CTRL). */
export const TOPS = {
  none: { label: 'Sin prenda' },
  tshirt: top('Camiseta', { loose: 1.035, cinch: 0, hem: 0.12, collar: 1.28, bare: 0, sleeveL: 0.42, sleeveLoose: 1.12, cuff: 1.16 }),
  tank: top('Sin mangas', { loose: 1.035, cinch: 0, hem: 0.12, collar: 1.0, bare: 1, sleeveL: 0, sleeveLoose: 1.0, cuff: 1.0 }),
  longsleeve: top('Manga larga', { loose: 1.035, cinch: 0, hem: 0.12, collar: 1.28, bare: 0, sleeveL: 2, sleeveLoose: 1.10, cuff: 1.06 }),
  shirt: top('Camisa', { openDepth: 0.16, openWidth: 0.3, buttons: 6, collarH: 0.11, collarFold: 1, loose: 1.07, cinch: 0.04, hem: 0.2, collar: 1.28, bare: 0, sleeveL: 2, sleeveLoose: 1.12, cuff: 1.05 }),
  vest: top('Chaleco', { openDepth: 0.55, openWidth: 0.35, buttons: 4, loose: 1.05, cinch: 0.06, hem: 0.1, collar: 1.2, bare: 1, sleeveL: 0, sleeveLoose: 1.0, cuff: 1.0 }),
  jacket: top('Saco', { openDepth: 0.5, openWidth: 0.4, buttons: 2, collarH: 0.11, collarFold: 1, loose: 1.12, cinch: 0.05, hem: 0.3, collar: 1.35, bare: 0, sleeveL: 2, sleeveLoose: 1.2, cuff: 1.1 }),
  openjacket: top('Saco abierto', { loose: 1.1, cinch: 0.03, hem: 0.3, collar: 1.35, bare: 0, sleeveL: 2, sleeveLoose: 1.2, cuff: 1.1, openDepth: 1, openWidth: 0.4, buttons: 0, collarH: 0.08, collarFold: 1 }),
  coat: top('Abrigo', { openDepth: 0.65, openWidth: 0.4, buttons: 4, collarH: 0.1, collarFold: 1, loose: 1.2, cinch: 0, hem: 0.45, collar: 1.45, bare: 0, sleeveL: 2, sleeveLoose: 1.25, cuff: 1.25 }),
  // túnicas de una pieza (griegas): el torso más una falda propia que baja hasta la rodilla o el tobillo
  tunic: top('Túnica (quitón)', { loose: 1.06, cinch: 0.06, hem: 0.12, collar: 1.3, bare: 0, sleeveL: 0.42, sleeveLoose: 1.14, cuff: 1.16, skirtL: 1.0, flare: 0.55, overfold: 0 }),
  peplos: top('Túnica (peplo)', { loose: 1.05, cinch: 0.08, hem: 0.1, collar: 1.2, bare: 0, sleeveL: 0.16, sleeveLoose: 1.3, cuff: 1.3, skirtL: 1.85, flare: 0.5, overfold: 0.6 }),
  // túnicas rectas: caída casi recta, bolsa de tela sobre el cinturón, mangas anchas, cuello amplio y ribete en el bajo
  tunicShort: top('Túnica corta', { loose: 1.18, cinch: 0.03, hem: 0.1, collar: 1.5, bare: 0, sleeveL: 0.55, sleeveLoose: 1.3, cuff: 1.28, skirtL: 0.85, flare: 0.1, overfold: 0, blouse: 0.6, trim: 0.12 }),
  tunicLong: top('Túnica larga', { loose: 1.16, cinch: 0.03, hem: 0.1, collar: 1.5, bare: 0, sleeveL: 0.5, sleeveLoose: 1.3, cuff: 1.3, skirtL: 1.55, flare: 0.12, overfold: 0, blouse: 0.55, trim: 0.14 }),
  gi: top('Chaqueta karategi', { openDepth: 0.55, openWidth: 0.5, loose: 1.07, cinch: 0, hem: 0.22, collar: 1.45, bare: 0, sleeveL: 1.68, sleeveLoose: 1.28, cuff: 2.0 }),
}

/** Prendas de la parte de abajo (claves de BOTTOM_CTRL). */
export const BOTTOMS = {
  none: { label: 'Sin prenda' },
  pants: { label: 'Pantalón', p: { hipLoose: 1.07, legL: 1.97, legLoose: 1.12, hemLoose: 1.1 } },
  long: { label: 'Pantalón ajustado', p: { hipLoose: 1.05, legL: 1.97, legLoose: 1.07, hemLoose: 1.06 } },
  flare: { label: 'Campana', p: { hipLoose: 1.05, legL: 2, legLoose: 1.04, hemLoose: 2.0 } },
  baggy: { label: 'Bombacho', p: { hipLoose: 1.15, legL: 2, legLoose: 1.5, hemLoose: 1.1 } },
  capri: { label: 'Pirata', p: { hipLoose: 1.05, legL: 1.5, legLoose: 1.06, hemLoose: 1.06 } },
  shorts: { label: 'Pantalón corto', p: { hipLoose: 1.05, legL: 0.5, legLoose: 1.08, hemLoose: 1.12 } },
  gipants: { label: 'Pantalón karategi', p: { hipLoose: 1.07, legL: 1.86, legLoose: 1.16, hemLoose: 1.75 } },
}

/** Calzado. h: fracción de la pierna que cubre (botas). */
export const SHOES = {
  none: { label: 'Descalzo' },
  sneakers: { label: 'Zapatillas', h: 0 },
  boots: { label: 'Botas', h: 0.3 },
  sandals: { label: 'Sandalias', sandal: true },   // suela y correas; el color es el del calzado
}

export const OUTFIT_DEFAULT = { clothColor: '#f2f2ee', pantsColor: '#f2f2ee', shoeColor: '#2a2a2e', beltColor: '#141414' }

/** Conjuntos que rellenan varias casillas a la vez. */
export const OUTFIT_PRESETS = {
  Karategi: { topWear: 'gi', bottomWear: 'gipants', shoes: 'none', beltOn: true, clothColor: '#f2f2ee', pantsColor: '#f2f2ee', beltColor: '#141414' },
  Deporte: { topWear: 'tshirt', bottomWear: 'shorts', shoes: 'sneakers', beltOn: false, clothColor: '#3a7bd5', pantsColor: '#222831', shoeColor: '#f2f2ee' },
  Casual: { topWear: 'longsleeve', bottomWear: 'long', shoes: 'boots', beltOn: false, clothColor: '#b04a3a', pantsColor: '#2f4a6b', shoeColor: '#3b2a1e' },
  Quitón: { topWear: 'tunic', bottomWear: 'none', shoes: 'sandals', beltOn: true, clothColor: '#f4efe2', shoeColor: '#8a6a3a', beltColor: '#8b6b3d' },
  Peplo: { topWear: 'peplos', bottomWear: 'none', shoes: 'sandals', beltOn: true, clothColor: '#e9dec3', shoeColor: '#8a6a3a', beltColor: '#7a5c34' },
  'Túnica corta': { topWear: 'tunicShort', bottomWear: 'none', shoes: 'sandals', beltOn: true, clothColor: '#ece3cc', beltColor: '#8a3b2e', shoeColor: '#8a6a3a' },
  'Túnica larga': { topWear: 'tunicLong', bottomWear: 'none', shoes: 'sandals', beltOn: true, clothColor: '#e4d8bd', beltColor: '#2f4a7a', shoeColor: '#8a6a3a' },
  Desnudo: { topWear: 'none', bottomWear: 'none', shoes: 'none', beltOn: false },
}


// ── Sastrería: parámetros de las prendas ────────────────────────────────────
/** Holgura que varía linealmente de `loose` (arranque) a `cuff` (final) a lo largo de una longitud L
 *  que cubre dos segmentos (0–1 el primero, 1–2 el segundo: brazo + antebrazo, muslo + pierna). */
function span(L, loose, cuff) {
  const f = (u) => loose + (cuff - loose) * (L > 0 ? u / L : 0)
  const a = Math.min(1, L), b = Math.max(0, L - 1)
  return { fr: [a, b], k1: [f(0), f(a)], k2: [f(1), f(1 + b)] }
}

/** [grupo, [[clave, etiqueta, mín, máx, paso], …]] */
export const TOP_CTRL = [
  ['Cuerpo', [
    ['loose', 'Holgura del torso', 1.0, 1.35, 0.005],
    ['cinch', 'Entallado de la cintura', 0, 0.2, 0.005],
    ['hem', 'Largo (bajo la cintura)', 0, 0.45, 0.01],
    ['collar', 'Contorno del cuello', 0.9, 2.0, 0.01],
    ['bare', 'Hombros al aire (0 = cubiertos)', 0, 1, 1],
  ]],
  ['Cuello', [
    ['collarH', 'Altura del cuello (0 = sin)', 0, 0.2, 0.005],
    ['collarFold', 'Cuello doblado (0 = alto; 1 = de camisa)', 0, 1, 0.01],
  ]],
  ['Abertura y botones', [
    ['openDepth', 'Abertura delantera (profundidad)', 0, 1, 0.01],
    ['openWidth', 'Abertura: anchura', 0.1, 1, 0.01],
    ['buttons', 'Botones', 0, 9, 1],
  ]],
  ['Falda, bolsa y ribete (túnica)', [
    ['skirtL', 'Largo de la falda (0 sin; 1 rodilla; 2 tobillo)', 0, 2, 0.01],
    ['flare', 'Vuelo de la falda', 0, 1, 0.01],
    ['overfold', 'Sobrepliegue sobre el pecho (largo; 0 sin)', 0, 1, 0.01],
    ['blouse', 'Bolsa de tela sobre el cinturón', 0, 1, 0.01],
    ['trim', 'Ribete del bajo (color del cinturón)', 0, 0.4, 0.01],
  ]],
  ['Mangas', [
    ['sleeveL', 'Largo (0 sin; 1 codo; 2 muñeca)', 0, 2, 0.01],
    ['sleeveLoose', 'Holgura en el hombro', 1.0, 1.6, 0.01],
    ['cuff', 'Holgura en el puño', 1.0, 2.2, 0.01],
  ]],
]
export const BOTTOM_CTRL = [
  ['Pierna', [
    ['hipLoose', 'Holgura de la cadera', 1.0, 1.3, 0.005],
    ['legL', 'Largo (1 rodilla; 2 tobillo)', 0.2, 2, 0.01],
    ['legLoose', 'Holgura en el muslo', 1.0, 1.6, 0.01],
    ['hemLoose', 'Boca de la pernera', 1.0, 2.2, 0.01],
  ]],
]

/** Datos de una prenda puesta: valores de fábrica + ajustes del usuario (`garmentP[id]`), o null si no hay. */
export const garment = (catalog, id, garmentP) => {
  const g = catalog[id]
  return g && g.p ? { ...g.p, ...(garmentP && garmentP[id]) } : null
}

/** Convierte los parámetros de una prenda de arriba en lo que consume Body2. */
export function resolveTop(q) {
  const s = span(q.sleeveL, q.sleeveLoose, q.cuff)
  return { k: q.loose, cinch: q.cinch, neck: q.collar, hem: q.hem, tube: q.bare > 0.5,
    openDepth: q.openDepth, openWidth: q.openWidth, buttons: q.buttons, collarH: q.collarH, collarFold: q.collarFold,
    skirtL: q.skirtL ?? 0, flare: q.flare ?? 0.5, overfold: q.overfold ?? 0, blouse: q.blouse ?? 0, trim: q.trim ?? 0,
    sleeve: s.fr, sk: [s.k1[0], s.k1[1]], fk: [s.k2[0], s.k2[1]] }
}
/** Ídem para el pantalón. */
export function resolveBottom(q) {
  const s = span(q.legL, q.legLoose, q.hemLoose)
  return { pk: q.hipLoose, thEnd: s.fr[0], shEnd: s.fr[1], tk: s.k1, sk: s.k2 }
}
