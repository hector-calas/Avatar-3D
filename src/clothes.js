// Catálogo de ropa. Cada prenda es una tabla de parámetros: Body2.jsx construye copias infladas
// de las piezas del cuerpo (en los mismos grupos articulados) con estos números.

/** Parte de arriba. k: inflado del torso; neck: radio del cuello; hem: cuánto baja bajo la cintura;
 *  sleeve: [fracción del brazo, fracción del antebrazo]; sk: inflado de la manga [arriba, abajo];
 *  top: si es 'tube', el borde superior queda bajo el hombro (sin mangas ni tirantes). */
export const TOPS = {
  none: { label: 'Sin camiseta' },
  gi: { label: 'Chaqueta karategi', k: 1.07, neck: 1.45, hem: 0.22, sleeve: [1, 0.68], sk: [1.28, 1.40], fk: [1.40, 2.10] },
  tshirt: { label: 'Camiseta', k: 1.035, neck: 1.28, hem: 0.12, sleeve: [0.42, 0], sk: [1.12, 1.16], fk: [1, 1] },
  longsleeve: { label: 'Manga larga', k: 1.035, neck: 1.28, hem: 0.12, sleeve: [1, 1], sk: [1.10, 1.06], fk: [1.10, 1.06] },
  tank: { label: 'Sin mangas', k: 1.035, neck: 1, hem: 0.12, sleeve: [0, 0], sk: [1, 1], fk: [1, 1], tube: true },
}

/** Parte de abajo. pk: inflado de la pelvis; tk: [arriba, abajo] del muslo; thEnd: fracción del muslo;
 *  sk: [arriba, abajo] de la pierna; shEnd: fracción de la pierna (0 = no llega a la rodilla). */
export const BOTTOMS = {
  none: { label: 'Sin pantalón' },
  gipants: { label: 'Pantalón karategi', pk: 1.07, tk: [1.16, 1.30], thEnd: 1, sk: [1.30, 1.75], shEnd: 0.86 },
  shorts: { label: 'Pantalón corto', pk: 1.05, tk: [1.08, 1.12], thEnd: 0.5, sk: [1, 1], shEnd: 0 },
  long: { label: 'Pantalón ajustado', pk: 1.05, tk: [1.07, 1.06], thEnd: 1, sk: [1.06, 1.06], shEnd: 0.97 },
}

/** Calzado. h: fracción de la pierna que cubre (botas). */
export const SHOES = {
  none: { label: 'Descalzo' },
  sneakers: { label: 'Zapatillas', h: 0 },
  boots: { label: 'Botas', h: 0.3 },
}

export const OUTFIT_DEFAULT = { clothColor: '#f2f2ee', pantsColor: '#f2f2ee', shoeColor: '#2a2a2e', beltColor: '#141414' }

/** Conjuntos que rellenan varias casillas a la vez. */
export const OUTFIT_PRESETS = {
  Karategi: { topWear: 'gi', bottomWear: 'gipants', shoes: 'none', beltOn: true, clothColor: '#f2f2ee', pantsColor: '#f2f2ee', beltColor: '#141414' },
  Deporte: { topWear: 'tshirt', bottomWear: 'shorts', shoes: 'sneakers', beltOn: false, clothColor: '#3a7bd5', pantsColor: '#222831', shoeColor: '#f2f2ee' },
  Casual: { topWear: 'longsleeve', bottomWear: 'long', shoes: 'boots', beltOn: false, clothColor: '#b04a3a', pantsColor: '#2f4a6b', shoeColor: '#3b2a1e' },
  Desnudo: { topWear: 'none', bottomWear: 'none', shoes: 'none', beltOn: false },
}
