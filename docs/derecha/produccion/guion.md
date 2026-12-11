# Spec — Guion: eventos con tiempo que dirigen la aplicación

> **Pestaña `script`** (grupo Producción, barra derecha) · panel `panels/ScriptTab.jsx` + `CueForm.jsx` · código en `script.js`, `scriptActions.js`, `scriptArgs.js`, `state/useScriptPlayer.js`.

> **Estado: G1 (guion y reproductor) y G2 (editor por lista) hechos (2026-12-05); G3 (línea de tiempo visual) pendiente.** Nace del spot de presentación (50 s) y sirve a la vez de contrato de eventos para el control por IA de [arquitectura.md](../../transversal/arquitectura.md): una lista de acciones con su tiempo, en JSON.

**Criterio de aceptación:** un guion (un `.json`) dirige la aplicación durante un rato: cambia el aspecto de un avatar en cada pulso, lo viste, cambia el escenario, rodea al avatar de objetos y de otros avatares y mueve la cámara; se reproduce desde la pestaña **Guion** y se graba a vídeo con `tools/grabar_toma.py`.

## Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Guion** | `▶ Reproducir guion`, Ritmo (BPM), «Desde el pulso», Duración (s) y «Repetir en bucle» |
| **Eventos** | Selector de acción, `+ Añadir`, la lista (filtrable y paginada) y el formulario del evento seleccionado (▶ Probar, ⌖ Usar la cámara actual, ☺ Usar la emoción actual, Duplicar, Borrar, «Repetir este evento») |
| **Archivo** | Guardar el guion suelto, cargarlo y «Nuevo» |
| **Acciones** | La referencia de las 15 acciones con su ayuda |

El detalle del editor está en §4.

## 1. Modelo de datos

```jsonc
{ "v": 1, "type": "script", "bpm": 120, "loop": false, "end": 50000,
  "cues": [ { "b": 0, "do": "avatar.play" },
            { "b": 8, "do": "avatar.random", "mode": 3, "body": true },
            { "t": 4000, "do": "camera.punch", "fov": -7, "ms": 260 } ] }
```

- **Tiempo de un evento:** `b` en **pulsos** (0 = el inicio; con 120 BPM un pulso son 500 ms) o `t` en **milisegundos**. Los eventos se ordenan por tiempo (a igual tiempo, el orden del archivo).
- **`end`** (opcional): duración total en ms; sin él, el último evento más un pulso. **`loop`**: vuelve a empezar al terminar.
- **Validación** (`sanitizeScript`, como el resto de la escena): acciones desconocidas o tiempos no válidos se descartan; `bpm` entre 30 y 300; hasta 4000 eventos.
- **En la escena:** el guion va en el archivo de escena (`script`) y también se guarda y se carga suelto desde la pestaña Guion. Una escena sin guion deja el guion vacío.

## 2. Acciones

Todos los argumentos son opcionales salvo los marcados. `target` es el avatar al que afecta: un número (posición en el reparto, 0 = el primero), `"all"` o `"others"`; por defecto, 0.

| Acción | Qué hace |
|---|---|
| `avatar.random` | Aspecto aleatorio (`mode` 1 típico, 2 variado, 3 libre; por defecto 3). `body: true` cambia también las proporciones del cuerpo; `emotion: false` no cambia la cara. |
| `avatar.outfit` | Cambia la ropa: `preset` (Karategi, Deporte, Casual, Desnudo) o `random: true` (prendas y colores al azar). |
| `avatar.set` | `patch: { clave: valor }` con las mismas claves del archivo del avatar (no toca la posición). |
| `avatar.face` | `emotion` (id) e `intensity` (0–1,4). |
| `avatar.walk` | Camina hasta un punto `x`, `y` del escenario y se para al llegar (o recorre `points: [{x, y}, …]`, hasta 10; `loop`). `gait`: `walk`, `jog`, `run` o `sneak`; `speed` (0,3–2). |
| `avatar.gesture` | Un gesto o cambio de posición: `gesture` = `wave`, `bow`, `nod`, `shake`, `point`, `crouch`, `sit` o `rise`. |
| `avatar.die` · `avatar.revive` | El avatar muere (deja de dibujarse y de actuar, sigue en el reparto con «☠») o revive donde murió. Es lo mismo que le pasa si cae por debajo de −100 ([fisica_y_efectos.md](../mundo/fisica_y_efectos.md) §3). |
| `avatar.speak` | La boca se mueve como si hablara o cantara (`on`: true, por defecto) o se cierra (`on`: false). Solo es el movimiento de la boca: no hay sonido (la voz llegará con P1). |
| `avatar.turn` | Se gira en el sitio hasta mirar a un punto (`x`, `y`) o a otro avatar (`toward`: su número en el reparto). |
| `avatar.play` / `avatar.stop` | Lanza o para la secuencia del avatar (la que tenga cargada, con sus posiciones relativas). |
| `world.set` | Cambia el escenario con **nombres de puntos de partida**: `floor`, `sky`, `room`, `light` (o la que propone el cielo o la sala) y `gradient: { colorA, colorB, scale… }` (fondo degradado). |
| `objects.set` / `objects.clear` | Sustituye los objetos por `list` (formato de objects.js) o los quita. |
| `objects.ring` | Objetos en anillo alrededor del primer avatar: `types` (ids), `n`, `radius`, `scale`, `seed`. Sustituye a los que hubiera. |
| `cast.ring` | Deja `n` avatares (hasta 5) en anillo de `radius` alrededor del primero, mirando hacia fuera, con aspecto y ropa aleatorios (`mode`) y su secuencia en marcha. Sustituye a los demás avatares. |
| `cast.clear` | Deja solo el primer avatar. |
| `camera.orbit` | La cámara gira alrededor de `center` `[x, y, z]` (coordenadas del escenario): `radius`, `height` (**altura de la cámara sobre el suelo**), `speed` (grados por segundo; negativo, al revés), `fov`, `phase`. Con `arc` (grados) no da la vuelta: oscila ±`arc` delante del avatar (`phase` = el centro del vaivén, 0 = de frente). Llamarla otra vez cambia los valores **con suavidad**; `off: true` la suelta. |
| `camera.shot` | Va a un encuadre guardado (`shot`: id o número, `move` en ms). |
| `camera.punch` | Un golpe de zoom al ritmo: `fov` (negativo acerca) y `ms`. |

## 3. Quién lo hace

- `src/script.js`: la lista de acciones con su ayuda, la validación y la conversión de pulsos a ms.
- `src/state/useScriptPlayer.js`: un temporizador por evento; `play(guion)` y `stop()`.
- `App.jsx` (`runCue`): lleva cada acción al estado de la aplicación (avatares, escenario, objetos, cámara). Reutiliza lo que ya existía: `randomAvatar`, `OUTFIT_PRESETS`, los puntos de partida de piso, cielo, sala y luz, `createObject` y los reproductores de secuencias.
- `src/scriptActions.js`: ropa aleatoria, proporciones aleatorias, anillos de objetos y de avatares.
- `CameraRig` en `Stage.jsx`: la órbita (con vaivén) y el golpe de zoom.
- `panels/ScriptTab.jsx` y `panels/CueForm.jsx`: la pestaña **Guion** (reproducir, editar, guardar y cargar); `src/scriptArgs.js`: los argumentos de cada acción, de donde sale el formulario.

## 4. Editor (pestaña Guion)

El guion se crea y se edita en la propia aplicación; no hace falta escribir JSON.

- **Guion:** reproducir o parar, **ritmo (BPM)**, **duración** total, **«desde el pulso»** (ensayar un tramo sin ver lo anterior) y bucle. Cambiar el BPM recalcula el tiempo de los eventos escritos en pulsos.
- **Eventos:** un selector de acción (agrupadas en Avatar, Escenario, Objetos, Reparto y Cámara) y «+ Añadir», que coloca el evento nuevo en el pulso del seleccionado. La lista se puede filtrar por grupo y se pagina de 30 en 30.
- **Evento seleccionado:** la acción, el **pulso** (con su tiempo en segundos) y un **formulario generado** con los argumentos de esa acción (`src/scriptArgs.js` + `panels/CueForm.jsx`): menús con los puntos de partida de piso, cielo, sala, luz y ropa, deslizadores, selector de objetos por categoría, tres números para el punto al que mira la cámara, colores del degradado, y un campo JSON para `avatar.set` y `objects.set`. Un argumento que no se toca no se guarda: el evento usa su valor por defecto. Al cambiar un pulso, la lista se reordena y el evento sigue seleccionado.
- **▶ Probar:** ejecuta ese evento ahora mismo, sobre lo que haya en pantalla.
- **⌖ Usar la cámara actual** (en `camera.orbit`): rellena a dónde mira, la distancia, la altura y el campo de visión con la cámara que ves. **☺ Usar la emoción actual** (en `avatar.face`).
- **Duplicar** (en el pulso siguiente) y **borrar**.
- **Repetir este evento:** «desde, hasta, cada» (en pulsos) copia el evento con sus ajustes en cada intervalo; es como se hizo el acto de las caras del spot (un `avatar.random` en cada pulso).
- **Archivo:** guardar el guion suelto (`type: script`, sin los `ms` calculados), cargarlo y «Nuevo» (guion vacío).

## 5. Herramientas (`tools/`)

- **`tools/spot/generar_spot.py`** escribe `Escena/spot.json`: una escena con el avatar que corre (`Camina_rapido.json` en bucle) y el guion del spot (50 s, 120 BPM, 133 eventos).
- **`tools/historias/viajero_en_la_aldea.py`** escribe `Escena/Historias/viajero_aldea.json`: «El viajero y el pozo», una historia de 30 s con dos avatares (viajero y aldeana, con su aspecto y su ropa), un banco añadido a la «Aldea medieval», cinco encuadres propios y 29 eventos de movimiento, gesto, emoción y cámara. Los ids de los encuadres deben ser `c<número>` o la escena los renumera.
- **`tools/grabar_toma.py`** graba una escena a vídeo **fotograma a fotograma**: abre `dist/index.html` en un navegador sin pantalla con un **reloj falso**, carga la escena, lanza el guion (o «Reproducir escena»), pliega las barras y oculta las ayudas, y avanza el reloj 1/30 s por imagen del lienzo; después monta el vídeo con `ffmpeg`. Como el tiempo lo controla el script, el vídeo sale fluido aunque el equipo dibuje despacio (en este equipo, sin GPU, ~0,13 s por fotograma). Requiere Playwright y ffmpeg.

## 6. El spot (50 s, 16:9, sin texto)

| Pulsos | Tiempo | Acto | Qué pasa |
|---|---|---|---|
| 0–8 | 0–4 s | Gancho | El avatar base corre sobre fondo morado; la cámara empieza a girar. |
| 8–28 | 4–14 s | Se crea por parámetros | Un aspecto nuevo (cara y cuerpo) en cada pulso; la cámara oscila delante, a la cara y a cuerpo entero. |
| 28–48 | 14–24 s | Vístelo | Karategi, Deporte y Casual; después, ropa y colores al azar en cada pulso; el fondo cambia de color cada 4 pulsos; contrapicado y picado. |
| 48–76 | 24–38 s | Construye el mundo | El escenario cambia cada 2 pulsos (14 combinaciones de piso, cielo y sala) y aparecen anillos de objetos y animales cada vez más grandes. |
| 76–100 | 38–50 s | Dale vida | Un círculo de seis avatares aleatorios corriendo, cambios de ropa a la vez, montaje de emociones y cámara cenital que se abre; vuelve el fondo morado del principio. |

## 7. Límites

- **El azar no tiene semilla:** `avatar.random` y la ropa aleatoria usan `Math.random`, así que cada grabación del spot sale con avatares distintos (la estructura, los tiempos y la cámara sí son iguales).
- **Las acciones cambian la escena de verdad** y no se deshacen: para repetir una toma desde el mismo punto hay que volver a cargar la escena.
- **El editor es una lista, no una línea de tiempo:** no se ve el ritmo de un vistazo ni se arrastran los eventos; eso es G3. Los generadores (como `generar_spot.py`) siguen siendo útiles para guiones largos.
- **El editor no deshace** los cambios y ▶ Probar ejecuta de verdad sobre la escena (cambia lo que haya en pantalla).
- **No hay texto, transiciones (destello, fundido), audio ni sincronía con una música:** el BPM solo sirve de unidad de tiempo. El audio se añade después en un editor de vídeo.
- **Movimiento (desde el 2026-12-07):** `avatar.walk`, `avatar.gesture` y `avatar.turn` dirigen a un avatar sin secuencias; falta saltar (`avatar.jump`), esperar a que llegue (el guion no sabe cuándo termina un movimiento: los tiempos se calculan a ojo, unos 2,6 u/s al 0,8 de velocidad) y las acciones de combate.
- **Máximo 6 avatares** (`cast.ring` deja hasta 5 más el primero) y 4000 eventos.
- La **cámara no sigue a un avatar**: la órbita gira alrededor de un punto fijo.
- Los eventos usan `setTimeout`: en un equipo lento la aplicación los dispara a su hora pero el dibujo va con retraso; la grabación con reloj falso evita ese problema.

## 8. Decisiones

- El guion es **JSON** y de **solo datos**, para que lo escriba una persona, un generador o una IA, y para que sea el contrato de eventos del backend.
- Los nombres de piso, cielo, sala y luz son los **puntos de partida** ya existentes: el guion no duplica catálogos.
- `camera.orbit` cambia **con suavidad** al repetirse, para encadenar planos sin cortes; el vaivén (`arc`) existe porque una vuelta completa enseña la nuca la mitad del tiempo y estropea los planos de caras.
- La herramienta de grabación vive **fuera de la aplicación** (Python + Playwright + ffmpeg): da calidad exacta sin cambiar cómo funciona el tiempo de la aplicación. Grabar desde la propia aplicación queda como mejora aparte.
