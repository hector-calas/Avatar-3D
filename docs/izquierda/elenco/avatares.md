# Spec — Varios avatares en la escena (reparto)

> **Pestaña `avatars`** (grupo Elenco, barra izquierda) · panel `panels/AvatarsTab.jsx` + `PositionPanel.jsx` · reparto en `state/castFile.js`.

> **Estado: A0–A6 hechos (2026-12-06); escena sin avatares permitida (2026-12-08).** Desarrolla la fase **E7** de [entorno.md](../../derecha/mundo/entorno.md) y el §6 de [coordenadas.md](../../transversal/coordenadas.md).

**Criterio de aceptación:** el usuario añade varios avatares a la escena, los selecciona, edita cada uno con los paneles de siempre, y guarda y carga el reparto completo en el archivo de escena, o un avatar suelto en su propio archivo.

## Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Reparto** | «N de 6 avatares» (o «Sin avatares»; se puede borrar el último), la lista (el seleccionado es el que editan los demás paneles), `+ Nuevo`, `Duplicar`, `Borrar`, `Congelar como estatua` (deja el avatar como objeto del escenario, ver [objetos.md](../../derecha/mundo/objetos.md)), `Ocultar` / `Mostrar`, «Aspecto aleatorio» (Típico, Variado, Libre: antes estaban sobre el lienzo), el nombre del seleccionado y «Aro azul bajo el seleccionado (si hay varios)» |
| **Posición y coordenadas** | X, Y, giro y **Tamaño** (×0,1 – ×4) del avatar en el escenario, `Centrar`, y la lectura de Z de la cabeza y del suelo ([coordenadas.md](../../transversal/coordenadas.md)) |
| **Cargar avatar nuevo** | Añade al reparto un archivo de avatar (y «☁ Biblioteca»), en un sitio libre del escenario |

## 1. Enfoque: un reparto con un avatar seleccionado

- **El reparto** es una lista de avatares (`avatars` en `App.jsx`, hasta `MAX_AVATARS = 6`). Cada elemento es `{ id, name, a, emo }`: `a` es el estado del avatar (un único objeto, `state/avatarState.js`) y `emo` su estado facial (`pose`, `emotionId`, `intensity`, `speaking`).
- **El seleccionado vive en los editores:** `useAvatar()` (`a`), `useEmotions()` (`emo`) y `avatarName`. Los paneles de Rostro, Cuerpo, Ropa, Posturas, Emociones, Posición y Secuencias **no cambian**: editan «el avatar», que ahora es el seleccionado.
- **Los demás avatares viven en la lista** como estado inerte. `cast` (un `useMemo`) junta la lista con el estado vivo del seleccionado, y es lo que se dibuja y se guarda.
- **Cambiar de avatar** (`enter` en `App.jsx`): se guarda el reparto actual, se carga el estado del elegido en los editores (`load` en `useAvatar`, `restore` en `useEmotions`) y se paran las secuencias y reacciones en curso.
- **Escena sin avatares (2026-12-08):** el reparto puede estar vacío (`avatars = []`, `selId = null`). «Borrar» ya no exige que queden 2; al borrar el último, los editores conservan su último estado como plantilla (no se dibuja y no se guarda) y «+ Nuevo» sigue añadiendo avatares por defecto. Sin avatar: los paneles que editan «el avatar seleccionado» (Rostro, Cuerpo, Ropa, Emociones, Posturas, Acciones, Secuencias) muestran el aviso `ui/NoAvatar.jsx` con un botón «Ir a Avatares»; la pestaña Avatares deja solo «+ Nuevo» y «Cargar avatar nuevo» (sin Duplicar, Congelar, Ocultar, nombre, aro ni Posición); el menú Archivo oculta avatar, postura, secuencia, ropa y emoción y deja la escena; desaparecen la etiqueta de emoción y los botones Típico/Variado/Libre. Las órdenes de guion que dependen del avatar (`cast.ring`, `cast.clear`, `objects.ring` centrado en él) no hacen nada, y las que se dirigen a un avatar por número se ignoran. El archivo de escena guarda y carga `avatars: []` como escena sin avatares (antes se tomaba como «conservar los actuales»; un archivo sin la clave `avatars`, o con avatares todos inválidos, los sigue conservando). Es la base de la muerte por caída (propuesta en [fisica_y_efectos.md](../../derecha/mundo/fisica_y_efectos.md)).
- **Gravedad y muerte (2026-12-08):** `gravity` (por defecto `true`, se guarda en el archivo del avatar) y `dead` (se guarda en la escena). Un avatar con gravedad que no tiene soporte bajo los pies (fuera del piso) cae; por debajo de −100 muere: no se dibuja ni actúa, su secuencia y sus reacciones se paran, y sigue en el reparto marcado «☠». Con él seleccionado, la pestaña muestra «☠ Revivir» y la casilla «Gravedad: cae fuera del piso». `avatar.die` y `avatar.revive` lo dirigen desde el guion. Detalle en [fisica_y_efectos.md](../../derecha/mundo/fisica_y_efectos.md) §3.
- Se eligió este diseño frente a convertir `useEmotions` y el reproductor en uno por avatar porque **no toca los paneles** y es mucho más pequeño. Su coste está en §4.

## 2. Qué hay

| Pieza | Dónde |
|---|---|
| Lista, selección, añadir, duplicar, borrar, renombrar, «cargar como nuevo» | `panels/AvatarsTab.jsx` (pestaña **Avatares**, al nivel de Escena y Objetos), lógica en `App.jsx` |
| Dibujo de todos los avatares y aro azul bajo el seleccionado (si hay varios) | `Stage.jsx` |
| Estado facial restaurable y `sanitizePose` | `state/useEmotions.js` |
| Reparto en archivo: `serializeActor`, `parseActor`, `newActor`, `slotX` | `state/castFile.js` |
| `avatars` dentro del archivo de escena | `state/sceneFile.js` |

- Cada avatar nuevo aparece en un sitio libre (`slotX`: 0, 5, −5, 10, −10…) y se mueve en la pestaña Avatares (sección «Posición en el escenario»).
- Cada avatar se apoya en el suelo y en los objetos por su cuenta (E4) y proyecta su sombra.
- **Archivo de escena:** `avatars: [ …formato del archivo de avatar… ]`, cada uno validado con `parseAvatar` y `sanitizePose`. Una escena sin `avatars` **deja los avatares que haya**; una con `avatars` los sustituye. Un archivo con más de 6 se recorta, y las entradas no válidas se descartan.
- **Archivo de avatar suelto:** sin cambios (`.json` v2 con postura y emoción). Desde el menú Archivo sustituye la personalización del seleccionado y **conserva su posición actual** en el escenario (`avatarX`, `avatarY`, `avatarYaw` del archivo se ignoran); desde la pestaña Avatares se añade «como nuevo» (se recoloca en un sitio libre).
- El botón **Base** vuelve a un solo avatar por defecto, además de reiniciar la escena.

## 3. Fases

| Fase | Contenido | Estado |
|---|---|---|
| **A0** | Reparto con un avatar seleccionado, sin cambio visible. | Hecho |
| **A1** | Pestaña Avatares y dibujo de varios. | Hecho |
| **A2** | Emoción y pose por avatar (por el cambio de selección). | Hecho |
| **A3** | Reparto en el archivo de escena y «cargar como nuevo». | Hecho |
| **A4** | Selección con clic en el lienzo, compartida con los objetos (O5). | Hecho |
| **A5** | Una secuencia por avatar y reproductores independientes. | Hecho |
| **A6** | Emoción en los pasos de la secuencia y reacciones por avatar. | Hecho |

## 6. Secuencias por avatar (A5)

- **Datos:** cada elemento del reparto lleva `seq: { name, loop, steps }`. El editor de secuencias (`useSequence`, panel Secuencias) edita la del seleccionado y se carga con `sequence.load` al cambiar de avatar, igual que los demás editores.
- **Reproducción:** `state/useCastPlayer.js` (sustituye al antiguo `useStepPlayer`) lleva un temporizador por avatar. `play(id, …)`, `stop(id)`, `show(id, …)`, `stopAll()` y `forget(id)`. Cada paso se aplica con `patchAvatar(id, postura)`, que va al editor si el avatar está seleccionado y a la lista si no. **Cambiar de avatar ya no para las secuencias.**
- **Interfaz:** el panel Secuencias muestra, si hay varios avatares, una sección «Todos los avatares» con cuántos pasos tiene cada uno, «▶ Reproducir todas» y «⏹ Parar todas»; la pestaña Avatares marca con ▶ los que están sonando. Editar los pasos de un avatar o mover su postura a mano para solo la secuencia de ese avatar.
- **Posiciones relativas (coreografías):** una secuencia puede marcarse `relative` (casilla «Posiciones relativas al avatar» en Secuencias → Reproducir; se guarda en el archivo de la secuencia). Al reproducirla, `placeSteps` (`state/sequenceState.js`) lleva las posiciones de los pasos al sitio del avatar: **el paso de partida ocurre donde esté el avatar** y los demás conservan su desplazamiento respecto a él. Es una transformación rígida: si el avatar mira hacia otro lado (`avatarYaw`), toda la coreografía gira con él (los giros de los pasos se suman a la diferencia de giro). La referencia es la última posición guardada en el paso de partida o antes; los pasos sin posición no cambian. Así, **la misma secuencia lanzada en cuatro avatares colocados a distancia no los superpone**. Las posiciones se calculan al dar al Play (o a «Reproducir todas»), una vez por reproducción, de modo que el bucle repite siempre el mismo recorrido. Sin la casilla, cada paso lleva al avatar a la posición exacta en que se guardó (como antes).
- **La misma secuencia para todos:** en Secuencias → Archivo, «↑ Cargar en todos» lee un archivo de secuencia y se lo da a **todos** los avatares, con las **posiciones relativas activadas** (para que no se superpongan; se puede desmarcar después). En «Todos los avatares», «⎘ Dar esta secuencia a todos» copia la que se está editando a los demás avatares (pasos, tiempos, bucle y relativas). Ambos paran las secuencias que estuvieran sonando. También está «Cargar en todos» en el menú Archivo. Los archivos de secuencia anteriores a las posiciones relativas (sin el campo `relative`) se leen como absolutas: para varios avatares hay que marcar la casilla o usar «Cargar en todos».
- **Emoción en los pasos (A6):** un paso puede llevar `emotion: { id, intensity, pose }`, la expresión facial completa (los 15 parámetros) más el id de la emoción para la etiqueta. Se guarda con la casilla «Incluir emoción» (junto a «Incluir posición»), que toma la expresión actual del avatar; en la lista de pasos se marca con ☺. Al reproducir, el paso aplica la expresión **al avatar al que pertenece**, esté o no seleccionado (`applyFace` en `App.jsx`). Un paso sin `emotion` no cambia la cara, y los archivos anteriores siguen valiendo. Como se guarda la pose completa, funciona con emociones propias y expresiones sin nombre. Va en el archivo de la secuencia y en el de escena.
- **Reacciones por avatar (A6):** `state/useReactionPlayer.js` lleva un conjunto de temporizadores por avatar (`run`, `stop`, `stopAll`, y `running` por avatar). Una reacción lanzada en un avatar **sigue sonando al cambiar de selección** y termina en neutra. Tocar a mano la emoción del avatar (elegir una, cambiar la intensidad o un parámetro, cargar una pose o reiniciar) para la reacción de ese avatar. «Base», cargar una escena o borrar un avatar paran las suyas.
- **Archivos:** la secuencia va dentro de cada avatar del archivo de escena (`sequence`, el formato de siempre). El archivo de avatar suelto no la lleva. Cargar una escena o pulsar «Base» para todas las secuencias.

## 3b. Tamaño del avatar (2026-12-12)
Parámetro `size` (1 = el de siempre; 0,1–4) para poner avatares a la escala de los objetos (barcos, un teatro romano…). Se guarda con el avatar y en la escena; la estatua lo conserva. Lo aplica `Face.jsx` con `root.scale` y el anclaje, que calcula los contactos en coordenadas del mundo, sigue apoyando los pies. Lo que se adapta: encuadres de cámara Cara/Busto/Completo (se escalan con el avatar seleccionado; «Escenario» no), aro de selección, avance al caminar (×`size`) con la frecuencia del paso dividida por √`size` (un gigante pisa más despacio), altura del salto (×`size`, duración ×√`size`) y alcance al bajar escalones. **Pendiente:** probarlo sobre cubiertas y gradas reales, la separación al repartir avatares, el guion con distancias (`avatar.walk` va en unidades del mundo), los gestos que apuntan a otro avatar y las colisiones (nada colisiona).

## 4. Límites

- **Secuencias y reacciones (A5, A6):** cada avatar tiene su secuencia y sus reacciones, y las reproduce por su cuenta, también cuando no está seleccionado (§6). Una acción continua (caminar, saludar) sí sigue, porque es parte del estado del avatar.
- Con posiciones relativas, repetir una secuencia **sin bucle** parte de donde terminó la anterior, así que el avatar se va desplazando en cada repetición (con bucle, vuelve a su recorrido). El paso 1 ocurre siempre «donde esté el avatar ahora».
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
