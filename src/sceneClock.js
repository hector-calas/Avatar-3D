// Reloj de la escena para lo que se mueve solo (islas flotantes, docs/derecha/mundo/objetos.md §12). Lo escribe `ClockSync`
// (SceneObjects.jsx) al principio de cada fotograma con el reloj de three.js —el mismo que usan las llamas y el agua, y el que
// la grabación de vídeo sustituye por uno fijo—, así el dibujo, el apoyo (`supports.js`) y el avatar que viaja encima ven el mismo
// instante y las tomas son reproducibles.
export const sceneClock = { t: 0 }
