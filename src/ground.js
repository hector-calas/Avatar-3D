// Sistema del escenario (ver docs/transversal/coordenadas.md): el suelo está en la altura 0 y el avatar
// se coloca sobre él. Con el escenario «Suelo» activo, Body2 sube o baja al avatar cada
// fotograma para que el punto más bajo de su cuerpo toque exactamente GROUND_Y.
export const GROUND_Y = 0

// Radio del escenario (disco del suelo y zona que cubre la sombra). Los avatares caben dentro:
// la posición X, Y del panel va de −(STAGE_RADIUS − 5) a +(STAGE_RADIUS − 5).
export const STAGE_RADIUS = 25

// Caída (gravedad fuera del piso, docs/derecha/mundo/fisica_y_efectos.md §3): aceleración en unidades/s²
// (≈ la del salto actual: 1,8 de altura en 0,62 s de vuelo) y altura por debajo de la cual el avatar «muere».
export const GRAVITY = 38
export const DEATH_Y = -100

// Altura del centro de la cabeza cuando el avatar por defecto está de pie (cadera −2.55,
// muslo 1.5, tibia 1.3, pie ≈ 0.08). Solo se usa para encuadrar la cámara en el escenario
// «Suelo»; la altura real la calcula el anclaje.
export const REST_HEAD_HEIGHT = 5.43
