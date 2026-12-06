import construccion from './data/escenaConstruccion.json'

/**
 * Escenas de partida («Nueva escena» en el menú Archivo y en la pestaña Escena). Cada una es un archivo de
 * escena normal (v: 1, el mismo formato que guarda «Guardar»), así que pasa por `parseScene` al cargarla.
 * Para añadir una base: un .json en src/data/ y una entrada aquí.
 */
export const BASE_SCENES = [
  {
    id: 'construccion',
    label: 'Construcción',
    hint: 'Piso de tierra de 80 × 80, luz de día, sin objetos y un avatar. Seis cámaras para recorrer la obra.',
    shot: 'General',   // encuadre al que va la cámara al crearla
    scene: construccion,
  },
]
