# Spec — Varios avatares en la escena (reparto)

> **Estado: A0–A3 y A5 hechos (2026-12-05); A4 pendiente.** Desarrolla la fase **E7** de [ESCENARIO.md](ESCENARIO.md) y el §6 de [COORDENADAS.md](../COORDENADAS.md).

**Criterio de aceptación:** el usuario añade varios avatares a la escena, los selecciona, edita cada uno con los paneles de siempre, y guarda y carga el reparto completo en el archivo de escena, o un avatar suelto en su propio archivo.

## 1. Enfoque: un reparto con un avatar seleccionado

- **El reparto** es una lista de avatares (`avatars` en `App.jsx`, hasta `MAX_AVATARS = 6`). Cada elemento es `{ id, name, a, emo }`: `a` es el estado del avatar (un único objeto, `state/avatarState.js`) y `emo` su estado facial (`pose`, `emotionId`, `intensity`, `speaking`).
- **El seleccionado vive en los editores:** `useAvatar()` (`a`), `useEmotions()` (`emo`) y `avatarName`. Los paneles de Rostro, Cuerpo, Ropa, Posturas, Emociones, Posición y Secuencias **no cambian**: editan «el avatar», que ahora es el seleccionado.
- **Los demás avatares viven en la lista** como estado inerte. `cast` (un `useMemo`) junta la lista con el estado vivo del seleccionado, y es lo que se dibuja y se guarda.
- **Cambiar de avatar** (`enter` en `App.jsx`): se guarda el reparto actual, se carga el estado del elegido en los editores (`load` en `useAvatar`, `restore` en `useEmotions`) y se paran las secuencias y reacciones en curso.
- Se eligió este diseño frente a convertir `useEmotions` y el reproductor en uno por avatar porque **no toca los paneles** y es mucho más pequeño. Su coste está en §4.

## 2. Qué hay

| Pieza | Dónde |
|---|---|
| Lista, selección, añadir, duplicar, borrar, renombrar, «cargar como nuevo» | `panels/AvatarsTab.jsx` (pestaña **Avatares**, al nivel de Escena y Objetos), lógica en `App.jsx` |
| Dibujo de todos los avatares y aro azul bajo el seleccionado (si hay varios) | `Stage.jsx` |
| Estado facial restaurable y `sanitizePose` | `state/useEmotions.js` |
| Reparto en archivo: `serializeActor`, `parseActor`, `newActor`, `slotX` | `state/castFile.js` |
| `avatars` dentro del archivo de escena | `state/sceneFile.js` |

- Cada avatar nuevo aparece en un sitio libre (`slotX`: 0, 5, −5, 10, −10…) y se mueve con la pestaña Posición.
- Cada avatar se apoya en el suelo y en los objetos por su cuenta (E4) y proyecta su sombra.
- **Archivo de escena:** `avatars: [ …formato del archivo de avatar… ]`, cada uno validado con `parseAvatar` y `sanitizePose`. Una escena sin `avatars` **deja los avatares que haya**; una con `avatars` los sustituye. Un archivo con más de 6 se recorta, y las entradas no válidas se descartan.
- **Archivo de avatar suelto:** sin cambios (`.json` v2 con postura y emoción). Desde el menú Archivo sustituye al seleccionado; desde la pestaña Avatares se añade «como nuevo» (se recoloca en un sitio libre).
- El botón **Base** vuelve a un solo avatar por defecto, además de reiniciar la escena.

## 3. Fases

| Fase | Contenido | Estado |
|---|---|---|
| **A0** | Reparto con un avatar seleccionado, sin cambio visible. | Hecho |
| **A1** | Pestaña Avatares y dibujo de varios. | Hecho |
| **A2** | Emoción y pose por avatar (por el cambio de selección). | Hecho |
| **A3** | Reparto en el archivo de escena y «cargar como nuevo». | Hecho |
| **A4** | Selección con clic en el lienzo, compartida con los objetos (O5). | Pendiente |
| **A5** | Una secuencia por avatar y reproductores independientes. | Hecho |

## 6. Secuencias por avatar (A5)

- **Datos:** cada elemento del reparto lleva `seq: { name, loop, steps }`. El editor de secuencias (`useSequence`, panel Secuencias) edita la del seleccionado y se carga con `sequence.load` al cambiar de avatar, igual que los demás editores.
- **Reproducción:** `state/useCastPlayer.js` (sustituye al antiguo `useStepPlayer`) lleva un temporizador por avatar. `play(id, …)`, `stop(id)`, `show(id, …)`, `stopAll()` y `forget(id)`. Cada paso se aplica con `patchAvatar(id, postura)`, que va al editor si el avatar está seleccionado y a la lista si no. **Cambiar de avatar ya no para las secuencias.**
- **Interfaz:** el panel Secuencias muestra, si hay varios avatares, una sección «Todos los avatares» con cuántos pasos tiene cada uno, «▶ Reproducir todas» y «⏹ Parar todas»; la pestaña Avatares marca con ▶ los que están sonando. Editar los pasos de un avatar o mover su postura a mano para solo la secuencia de ese avatar.
- **Archivos:** la secuencia va dentro de cada avatar del archivo de escena (`sequence`, el formato de siempre). El archivo de avatar suelto no la lleva. Cargar una escena o pulsar «Base» para todas las secuencias.

## 4. Límites

- **Secuencias (A5):** cada avatar tiene la suya y la reproduce por su cuenta, también cuando no está seleccionado (§6). Lo que **sigue sin ser por avatar** son las **reacciones y emociones temporizadas** (`runReaction` en `useEmotions`): corren solo para el seleccionado y se paran al cambiar de avatar; el resto conserva su última expresión. Una acción continua (caminar, saludar) sí sigue, porque es parte del estado del avatar.
- Las secuencias de varios avatares **empiezan a la vez, pero no están sincronizadas**: cada una lleva su temporizador. Una coreografía exacta pide una línea de tiempo común, que encaja con la cámara.
- Los avatares **no colisionan** entre sí: se pueden atravesar.
- Hay un **tope de 6** avatares, provisional: no se ha medido el rendimiento con más. Cada avatar son muchas mallas y una simulación por fotograma.
- Todos comparten la lista de emociones propias (se guarda en el navegador), la ropa y los colores son por avatar.
- El aro azul se pone en el suelo, en la posición pedida (`avatarX`, `avatarY`), no en la suavizada, así que durante un movimiento va un poco por delante.

## 5. Decisiones

- El archivo de escena **incluye** los avatares: cargarla reproduce el reparto completo.
- Una escena sin `avatars` conserva los actuales (las escenas antiguas no borran el reparto).
- Un nombre vacío se guarda vacío; la lista muestra «Avatar N».
- La pestaña se llama **Avatares**, al nivel de Escena y Objetos.
