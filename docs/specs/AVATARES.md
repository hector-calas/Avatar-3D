# Spec — Varios avatares en la escena (reparto)

> **Estado: A0–A3 hechos (2026-12-05); A4 pendiente.** Desarrolla la fase **E7** de [ESCENARIO.md](ESCENARIO.md) y el §6 de [COORDENADAS.md](../COORDENADAS.md).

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

## 4. Límites

- **Solo el seleccionado «actúa»:** las secuencias de posturas y las reacciones temporizadas corren solo para él, y se **paran al cambiar de avatar**. Los demás conservan su última pose y su última expresión. Una acción continua (caminar, saludar) sí sigue, porque es parte del estado del avatar. Una **coreografía de varios a la vez** exige un reproductor por avatar o una línea de tiempo común; queda para cuando se haga la línea de tiempo con la cámara.
- Los avatares **no colisionan** entre sí: se pueden atravesar.
- Hay un **tope de 6** avatares, provisional: no se ha medido el rendimiento con más. Cada avatar son muchas mallas y una simulación por fotograma.
- Todos comparten la lista de emociones propias (se guarda en el navegador), la ropa y los colores son por avatar.
- El aro azul se pone en el suelo, en la posición pedida (`avatarX`, `avatarY`), no en la suavizada, así que durante un movimiento va un poco por delante.

## 5. Decisiones

- El archivo de escena **incluye** los avatares: cargarla reproduce el reparto completo.
- Una escena sin `avatars` conserva los actuales (las escenas antiguas no borran el reparto).
- Un nombre vacío se guarda vacío; la lista muestra «Avatar N».
- La pestaña se llama **Avatares**, al nivel de Escena y Objetos.
