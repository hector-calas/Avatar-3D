import { parseScene } from '../state/sceneFile.js'
import { parseActor } from '../state/castFile.js'
import { parseLog } from '../buildLog.js'
import { parseSequence } from '../state/sequenceState.js'
import kata from './kata.json'
import concierto from '../../Escena/Deporte_y_Espectaculo/concierto.json'
import ribera from '../../Escena/Naturaleza/ribera_lago.json'
import egipto from '../../Escena/Ciudades_e_Historia/egipto.json'
import templo from '../../Escena/Ciudades_e_Historia/templo_japones.json'
import calle from '../../Escena/Ciudades_e_Historia/calle_noche.json'
import costa from '../../Escena/Naturaleza/costa_playa.json'
import espacio from '../../Escena/Estilizados/plataforma_espacio.json'
import estudio from '../../Escena/Estilizados/estudio_fotografico.json'
import logLago from '../../Registros/ribera_lago.json'
import logEgipto from '../../Registros/egipto.json'
import logJapon from '../../Registros/templo_japones.json'
import logCalle from '../../Registros/calle_noche.json'
import logCosta from '../../Registros/costa_playa.json'
import logEspacio from '../../Registros/plataforma_espacio.json'
import V1 from '../../Avatars/V1.json'
import V2 from '../../Avatars/V2.json'
import V3 from '../../Avatars/V3.json'
import V4 from '../../Avatars/V4.json'
import V5 from '../../Avatars/V5.json'
import loquillo from '../../Avatars/loquillo1.json'
import pepe from '../../Avatars/pepe1.json'
import personaje from '../../Avatars/personaje1.json'

// Escenas de la página de inicio (home/Home.jsx): seis de las escenas de ejemplo con unos cuantos de los avatares de
// ejemplo paseando por ellas, mientras la cámara gira. Las escenas de `Escena/` casi no traen avatares, así que se
// reparten aquí. Regla de las escenas: el centro de radio 9 está libre, y las rutas no salen de él.
//   cam: { r: radio de la órbita, h: altura de la cámara, s: grados por segundo, fov, c: centro [x, y, z] }

const AVATARS = { V1, V2, V3, V4, V5, loquillo, pepe, personaje }

/** Ruta circular de `n` puntos de radio `r` alrededor del centro, empezando en el ángulo `a0` (grados). */
const ring = (r, n, a0 = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => {
  const a = ((a0 + (360 / n) * i) * Math.PI) / 180
  return { x: +(cx + Math.cos(a) * r).toFixed(1), y: +(cy + Math.sin(a) * r).toFixed(1) }
})

export const HOME_SCENES = [
  {
    id: 'lago', log: logLago, file: ribera,
    name: { es: 'La orilla del lago', en: 'The lakeshore', fr: 'La rive du lac' },
    cam: { r: 21, h: 5.5, s: 5, fov: 44, c: [0, 0, 3] },
    cast: [['V2', ring(5, 5, 0), 0.8], ['personaje', ring(7, 4, 200), 0.65]],
  },
  {
    id: 'egipto', log: logEgipto, file: egipto,
    name: { es: 'Egipto, al caer la tarde', en: 'Egypt at dusk', fr: 'L’Égypte au crépuscule' },
    cam: { r: 26, h: 9, s: -5, fov: 42, c: [0, 0, 3] },
    cast: [['V1', ring(6, 6, 30), 0.85], ['pepe', ring(4, 4, 160), 0.7], ['V5', ring(7.5, 5, 250), 0.6]],
  },
  {
    id: 'japon', log: logJapon, file: templo,
    name: { es: 'El templo japonés', en: 'The Japanese temple', fr: 'Le temple japonais' },
    cam: { r: 19, h: 4.5, s: 5.5, fov: 44, c: [0, 0, 3] },
    cast: [['V3', ring(5, 5, 90), 0.7], ['loquillo', ring(6.5, 4, 270), 0.8]],
  },
  {
    id: 'calle', log: logCalle, file: calle,
    name: { es: 'Calle de noche', en: 'Night street', fr: 'Rue de nuit' },
    cam: { r: 18, h: 3.6, s: -6, fov: 48, c: [0, 0, 2.8] },
    cast: [['V4', ring(5, 5, 20), 0.9], ['V1', ring(6, 4, 200), 0.75]],
  },
  {
    id: 'costa', log: logCosta, file: costa,
    name: { es: 'La costa', en: 'The coast', fr: 'La côte' },
    cam: { r: 22, h: 5, s: 5, fov: 44, c: [0, 0, 2.8] },
    cast: [['V5', ring(5.5, 5, 45), 0.8], ['V3', ring(7, 4, 225), 0.7]],
  },
  {
    id: 'espacio', log: logEspacio, file: espacio,
    name: { es: 'Plataforma entre estrellas', en: 'A platform among the stars', fr: 'Une plateforme parmi les étoiles' },
    cam: { r: 22, h: 7, s: 6.5, fov: 44, c: [0, 0, 3] },
    cast: [['V2', ring(4, 4, 0), 0.85], ['pepe', ring(6.5, 5, 135), 0.7], ['V4', ring(7.5, 4, 300), 0.6]],
  },
  // el estudio de «Tu avatar»: no entra en la rotación (hidden), solo lo usa esa exposición
  { id: 'estudio', hidden: true, file: estudio, name: { es: 'El estudio', en: 'The studio', fr: 'Le studio' }, cam: { r: 11, h: 5.4, s: 6, fov: 34, c: [0, 0, 5] }, cast: [] },
  // el dojo de «Tus coreografías»: la escena de la kata (home/kata.json, ver tools/home/kata_para_inicio.py); los avatares y su secuencia salen del archivo
  { id: 'kata', hidden: true, fromScene: true, file: kata, name: { es: 'El dojo: kata Ananku', en: 'The dojo: Ananku kata', fr: 'Le dojo : kata Ananku' }, cam: { r: 30, h: 8, s: 0, fov: 40, c: [0, 0, 3] }, cast: [] },
  // el escenario de «Tus coreografías» para los bailes (la escena del concierto, sin avatares)
  { id: 'baile', hidden: true, file: concierto, name: { es: 'El escenario del concierto', en: 'The concert stage', fr: 'La scène du concert' }, cam: { r: 28, h: 6, s: 0, fov: 44, c: [0, 0, 3.4] }, cast: [] },
]

/** Las escenas que pasan solas y salen en los puntos de abajo (todas menos las ocultas). */
export const VISIBLE_SCENES = HOME_SCENES.filter((s) => !s.hidden)

/**
 * Prepara una escena de inicio: la escena ya validada (`parseScene`) y el reparto con cada avatar caminando en su ruta.
 * `outfit` pone ropa al azar a quien no la lleva (los avatares de ejemplo están desnudos).
 */
export function buildHomeScene(def, outfit) {
  const sc = parseScene(def.file)
  if (def.fromScene) {   // el reparto y la secuencia de la escena misma (la coreografía): `kata` = la secuencia que hacen todos
    return { ...sc, cast: (sc.avatars ?? []).map((actor, i) => ({ id: 'h' + (i + 1), ...actor })), log: null, kata: parseSequence({ type: 'sequence', ...def.file.kata }) }
  }
  const cast = def.cast.map(([key, route, speed], i) => {
    const actor = parseActor(AVATARS[key])
    const a = { ...actor.a, ...(actor.a.topWear === 'none' ? outfit() : {}),
      avatarX: route[0].x, avatarY: route[0].y, avatarYaw: 0,
      route, routeI: 1 % route.length, routeLoop: true, routing: true, walking: true, gait: 'walk', walkSpeed: speed }
    return { id: 'h' + (i + 1), ...actor, a }
  })
  return { ...sc, cast, log: def.log ? parseLog(def.log) : null }   // `log`: el plano (registro de construcción) del mundo
}

/** El avatar de «Tu avatar»: quieto en el centro, de cara a la cámara; Home.jsx le cambia la cara y la ropa cada pocos segundos. */
export function buildPresenter(outfit) {
  const actor = parseActor(AVATARS.V2)
  return { id: 'presenter', ...actor, a: { ...actor.a, ...outfit(), avatarX: 0, avatarY: 0, avatarYaw: 0, walking: false, routing: false } }
}

/** El compañero de «Tus acciones»: un avatar quieto a un lado, hacia el que el principal se gira y al que saluda. */
export function buildFriend(outfit) {
  const actor = parseActor(AVATARS.V4)
  return { id: 'friend', ...actor, a: { ...actor.a, ...outfit(), avatarX: 7, avatarY: 1.5, avatarYaw: 0, walking: false, routing: false } }
}

/** Un bailarín de «Tus coreografías»: un avatar de ejemplo con ropa, quieto en (x, y) y de cara al público. */
export function buildDancer(key, x, y, outfit, id) {
  const actor = parseActor(AVATARS[key])
  return { id, ...actor, a: { ...actor.a, ...(actor.a.topWear === 'none' ? outfit() : {}), avatarX: x, avatarY: y, avatarYaw: 0, walking: false, routing: false } }
}
