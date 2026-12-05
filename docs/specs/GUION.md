# Spec — Guion: eventos con tiempo que dirigen la aplicación

> **Estado: G1 hecho (2026-12-05).** Nace del spot de presentación (50 s) y sirve a la vez de contrato de eventos para el control por IA de [ARQUITECTURA.md](../ARQUITECTURA.md): una lista de acciones con su tiempo, en JSON.

**Criterio de aceptación:** un guion (un `.json`) dirige la aplicación durante un rato: cambia el aspecto de un avatar en cada pulso, lo viste, cambia el escenario, rodea al avatar de objetos y de otros avatares y mueve la cámara; se reproduce desde la pestaña **Guion** y se graba a vídeo con `tools/grabar_toma.py`.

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
- `panels/ScriptTab.jsx`: la pestaña **Guion** (reproducir, bucle, guardar y cargar, lista de eventos y de acciones).

## 4. Herramientas (`tools/`)

- **`tools/spot/generar_spot.py`** escribe `Escena/spot.json`: una escena con el avatar que corre (`Camina_rapido.json` en bucle) y el guion del spot (50 s, 120 BPM, 133 eventos).
- **`tools/grabar_toma.py`** graba una escena a vídeo **fotograma a fotograma**: abre `dist/index.html` en un navegador sin pantalla con un **reloj falso**, carga la escena, lanza el guion (o «Reproducir escena»), pliega las barras y oculta las ayudas, y avanza el reloj 1/30 s por imagen del lienzo; después monta el vídeo con `ffmpeg`. Como el tiempo lo controla el script, el vídeo sale fluido aunque el equipo dibuje despacio (en este equipo, sin GPU, ~0,13 s por fotograma). Requiere Playwright y ffmpeg.

## 5. El spot (50 s, 16:9, sin texto)

| Pulsos | Tiempo | Acto | Qué pasa |
|---|---|---|---|
| 0–8 | 0–4 s | Gancho | El avatar base corre sobre fondo morado; la cámara empieza a girar. |
| 8–28 | 4–14 s | Se crea por parámetros | Un aspecto nuevo (cara y cuerpo) en cada pulso; la cámara oscila delante, a la cara y a cuerpo entero. |
| 28–48 | 14–24 s | Vístelo | Karategi, Deporte y Casual; después, ropa y colores al azar en cada pulso; el fondo cambia de color cada 4 pulsos; contrapicado y picado. |
| 48–76 | 24–38 s | Construye el mundo | El escenario cambia cada 2 pulsos (14 combinaciones de piso, cielo y sala) y aparecen anillos de objetos y animales cada vez más grandes. |
| 76–100 | 38–50 s | Dale vida | Un círculo de seis avatares aleatorios corriendo, cambios de ropa a la vez, montaje de emociones y cámara cenital que se abre; vuelve el fondo morado del principio. |

## 6. Límites

- **El azar no tiene semilla:** `avatar.random` y la ropa aleatoria usan `Math.random`, así que cada grabación del spot sale con avatares distintos (la estructura, los tiempos y la cámara sí son iguales).
- **Las acciones cambian la escena de verdad** y no se deshacen: para repetir una toma desde el mismo punto hay que volver a cargar la escena.
- **No hay editor de eventos:** el guion se escribe a mano o con un generador (como `generar_spot.py`); la pestaña lo muestra pero no lo edita.
- **No hay texto, transiciones (destello, fundido), audio ni sincronía con una música:** el BPM solo sirve de unidad de tiempo. El audio se añade después en un editor de vídeo.
- **Máximo 6 avatares** (`cast.ring` deja hasta 5 más el primero) y 4000 eventos.
- La **cámara no sigue a un avatar**: la órbita gira alrededor de un punto fijo.
- Los eventos usan `setTimeout`: en un equipo lento la aplicación los dispara a su hora pero el dibujo va con retraso; la grabación con reloj falso evita ese problema.

## 7. Decisiones

- El guion es **JSON** y de **solo datos**, para que lo escriba una persona, un generador o una IA, y para que sea el contrato de eventos del backend.
- Los nombres de piso, cielo, sala y luz son los **puntos de partida** ya existentes: el guion no duplica catálogos.
- `camera.orbit` cambia **con suavidad** al repetirse, para encadenar planos sin cortes; el vaivén (`arc`) existe porque una vuelta completa enseña la nuca la mitad del tiempo y estropea los planos de caras.
- La herramienta de grabación vive **fuera de la aplicación** (Python + Playwright + ffmpeg): da calidad exacta sin cambiar cómo funciona el tiempo de la aplicación. Grabar desde la propia aplicación queda como mejora aparte.
