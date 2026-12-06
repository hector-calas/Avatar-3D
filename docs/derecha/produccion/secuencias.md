# Spec — Secuencias (pestaña **Secuencias**, grupo Producción, barra derecha)

> **Estado: hecho (2026-12-06).** Pestaña `secuencias` · panel `panels/SequencePanel.jsx` (+ `SequenceFile.jsx`) · estado `state/sequenceState.js` (`useSequence`, formato) · reproductor `state/useCastPlayer.js` (un temporizador por avatar) · ejemplos en `Postura y posicion/`. Esta spec reúne lo que antes estaba solo en el README y en [avatares.md](../../izquierda/elenco/avatares.md) §6.

**Criterio de aceptación:** el usuario encadena posturas (con posición y emoción opcionales) en una lista con tiempos, la reproduce con bucle, la edita paso a paso, la guarda y carga como archivo, y cada avatar del reparto tiene y reproduce la suya.

## 1. Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Todos los avatares** | Solo con varios avatares: lanzar o parar a la vez las secuencias de todo el reparto |
| **Reproducir** | ⏮, ▶ Play (desde el paso seleccionado), Pausa, «Repetir en bucle» y «Posiciones relativas al avatar» (sin marcar, cada paso lleva al avatar a la posición exacta en que se guardó) |
| **Tiempo** | «Mismo tiempo para todos los pasos» (ms) con «Aplicar a todos»; es también el tiempo de los pasos nuevos |
| **Pasos** | «Incluir posición en el escenario» e «Incluir emoción (la expresión actual de la cara)», `+ Añadir paso`, `⟳ Actualizar paso`, `Vaciar`, la lista de pasos (duración, subir, bajar, quitar; ⌖ si lleva posición, ☺ si lleva emoción) y `↑ Añadir posturas de archivo…` |
| **Archivo** | `↓ Guardar` / `↑ Cargar` (y «☁ Biblioteca»); en ☰ Archivo también «Cargar en todos» |

## 2. Cómo funciona

- **Paso** = una postura (formato corto, ver [posturas.md](../../izquierda/avatar/posturas.md)) con su tiempo `holdMs` (ms, mínimo 50, máximo 60 000, por defecto 1000), una posición opcional y una emoción opcional (`{ id, intensity, pose }`; sin ella la cara no cambia).
- **Añadir:** desde la postura actual o desde archivos de postura (varios a la vez, en el orden elegido; se copian dentro de la secuencia).
- **Editar:** duración, subir, bajar, quitar, actualizar con la postura actual, vaciar. Editar detiene la reproducción.
- **Reproducir:** Play desde el paso seleccionado, Pausa, ⏮ y bucle; sin bucle se detiene tras el último paso. Las poses se suavizan solas al pasar de un paso a otro (el muelle de `Body2`, y `poseSpeed` de cada paso), así que `holdMs` incluye el tiempo de la transición.
- **Una secuencia por avatar** (A5): cada elemento del reparto lleva `seq: { name, loop, steps }`; el editor edita la del seleccionado, y `useCastPlayer` (`play(id, …)`, `stop(id)`, `show(id, …)`, `stopAll()`, `forget(id)`) lleva un temporizador por avatar. «Todos los avatares» y «Cargar en todos» reparten una secuencia con posiciones relativas a cada avatar.
- **Emoción por paso** (A6) y reacciones por avatar: ver [emociones.md](../../izquierda/avatar/emociones.md).
- **Guion:** `avatar.play` / `avatar.stop` lanzan o paran la secuencia de un avatar ([guion.md](guion.md)); «▶ Reproducir escena» la lanza a la vez que el recorrido de cámara ([camara.md](../mundo/camara.md)).

## 3. Modelo de datos

`{ v: 2, type: 'sequence', name, loop, relative?, steps: [ { name, holdMs, pose, pos?, emotion? } ] }`. Los archivos antiguos con `hold` en segundos se siguen leyendo; los `v: 1` se migran. Ejemplos: `Postura y posicion/Camina.json` (8 pasos de 250 ms, en bucle), `Golpes de puno/`, `Patadas/`, `Secuencias_combate/`, `Ananku/Ananku.json`. Ver [archivo.md](../../transversal/archivo.md).

## 4. Límites

- Los pasos llevan la expresión facial (opcional) pero **no acciones** (caminar, saltar, saludar).
- Sin interpolación lineal ni curvas de tiempo: solo el muelle de las articulaciones.
- **No se guarda sola:** hay que guardarla en archivo.
- Las secuencias de los avatares y el recorrido de la cámara empiezan a la vez pero no están sincronizados: cada uno lleva su temporizador (la línea de tiempo común es G3, [guion.md](guion.md)).
- Máximo 6 avatares, cada uno con su secuencia.

## 5. Pendiente

- Línea de tiempo visual y reloj común (G3).
- Pasos con acciones (caminar hasta un punto, saltar) como eventos con `target` ([produccion_de_video.md](produccion_de_video.md)).
