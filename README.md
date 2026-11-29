# Face3D · avatar 3D paramétrico

Avatar 3D con cara y cuerpo paramétricos (React 18 + Vite + three.js / react-three-fiber). Todo el aspecto —cabeza, pelo, rasgos, barba, cuerpo, colores— y su postura se definen con parámetros; se editan en vivo, se generan al azar y se guardan como archivos `.json`. Se puede colocar sobre un suelo con sombra, moverlo por el escenario y encadenar posturas en secuencias. Es el **prototipo / renderizador**; el backend y el avatar FLAME están planificados en `docs/` pero **todavía no existen**.

## Arrancar

Requiere Node.js 18 o superior.

```bash
npm install
npm run dev              # desarrollo
npm run build            # build normal (dist/)
```

- **Windows:** doble clic en `iniciar.bat` (instala dependencias la primera vez y abre el navegador).
- **Un único `index.html` autocontenido:** `SINGLE=1 npm run build` en bash; en PowerShell `$env:SINGLE=1; npm run build`; en cmd `set SINGLE=1 && npm run build`.
- Vite no fija el puerto (usa 5173 o el siguiente libre). El `localStorage` es distinto en cada puerto: por eso las posturas y secuencias se guardan en archivos y no en el navegador (ver «Archivos»).

## Interfaz

| Zona | Contenido |
|---|---|
| **Barra izquierda** | Pestañas **Rostro** (Cabeza, Pelo, Ojos, Cejas, Boca, Nariz, Orejas, Barba / Bigote), **Cuerpo** (Torso, Volumen, Brazos, Piernas) y **Escena** (Escenario y Fondo). |
| **Centro** | Lienzo 3D con órbita (sin desplazamiento lateral, distancia 3.6–14). Insignia con la emoción actual. Ejes de referencia arriba a la derecha. Botón **☰ Archivo** arriba a la izquierda. |
| **Botones del lienzo** | `↺ Base` restaura el avatar, la expresión y el fondo por defecto (y detiene kata, salsa y secuencias). Vista `Cara / Busto / Completo`. `Típico`, `Variado` y `Libre` generan un avatar aleatorio. |
| **Barra derecha** | Pestañas (3 por fila) **Emociones**, **Movimientos**, **Posturas**, **Posición** y **Secuencias**. |

### Aleatorio
- **Típico:** distribución normal alrededor de cada forma, picks ponderados, nunca falta ningún rasgo.
- **Variado:** igual, pero pueden faltar pelo, cejas, boca, nariz u orejas.
- **Libre:** todo uniforme al azar, incluido el perfil de anchura.
No toca la barba, el bigote ni el cuerpo.

## Archivos

Todo lo que se guarda en disco está en **☰ Archivo** (y, para posturas y secuencias, también en su pestaña). Todos los archivos son `.json` con `v: 1`; al descargar, los espacios del nombre pasan a `_`.

| Qué | Formato | Notas |
|---|---|---|
| **Avatar** | `{ v, name, <aspecto>, <cuerpo>, <postura>, <posición>, pose, emotionId, intensity }` | Claves en `state/avatarState.js` (`SAVED_KEYS`). Al cargar solo se aceptan claves conocidas con el tipo esperado. No guarda las acciones en curso (caminar, saludar). |
| **Postura** | `{ v, type:'posture', name, pose:{arR…kL, yaw}, pos?:{x,y,yaw} }` | `pos` solo si se marca «Incluir posición». La altura Z no se guarda. Acepta también el formato antiguo `{ postures:{…} }` (usa la primera). |
| **Secuencia** | `{ v, type:'sequence', name, loop, steps:[{ name, hold, pose, pos? }] }` | `hold` en segundos (0,2–60; por defecto 2). Los pasos usan el formato de postura. |
| **Emoción** | `{ v, type:'emotion', name, pose:{15 parámetros} }` | Es la expresión facial actual. Solo se aceptan los 15 parámetros conocidos. |

**Emociones propias de la lista:** «Guardar como…» en la pestaña Emociones sigue almacenando en `localStorage` (clave `face3d.customEmotions`), no en archivo.

## Estructura

```
src/
├─ main.jsx, App.jsx        composición: hooks, barras laterales, botones del lienzo
├─ Stage.jsx                lienzo 3D: avatar, escenario, cámara, ejes
├─ Face.jsx                 cabeza y rasgos, simulación facial, posición en el escenario
├─ Body2.jsx                cuerpo articulado y anclaje al suelo
├─ SceneBackground.jsx      escenarios (STAGES) y fondos (BACKDROPS), luces, suelo y sombra
├─ ParametricBackground.jsx, BackgroundPanel.jsx, backgrounds.js   fondos paramétricos
├─ AxesGizmo.jsx            ejes de referencia (diestros, Z arriba)
├─ ground.js                altura del suelo y encuadre de cámara
├─ headShapes.js, hair.js, parts.js, emotions.js, reactions.js     catálogos y geometría
├─ ananku.js, salsa.js, stances.js   datos del kata, la salsa y las posturas de karate
├─ state/
│  ├─ avatarState.js        useAvatar(): estado de UN avatar como un único objeto
│  ├─ useEmotions.js        pose facial, emociones propias, reacciones
│  ├─ useStepPlayer.js      reproductor de pasos (kata, salsa, secuencias)
│  ├─ sequenceState.js      useSequence() y formato de secuencia
│  ├─ postureFile.js, emotionFile.js   formato de los archivos
│  ├─ randomize.js          aleatorización
│  └─ storage.js            localStorage y descarga/lectura de archivos
├─ panels/                  un componente por panel (FaceTab, BodyTab, SceneTab,
│                           EmotionsPanel, MotionPanel, KataPanel, SalsaPanel,
│                           PosturesPanel, PositionPanel, SequencePanel,
│                           FileMenu, PostureFile, SequenceFile, EmotionFile)
├─ ui/                      Section, Slider / AvatarSliders, CatalogChips / ColorRow
└─ Body.jsx, Body1.jsx      versiones anteriores del cuerpo; ningún archivo las importa
docs/                       ROADMAP, arquitectura, coordenadas, plan FLAME, tipos de cabeza y specs
```

## Cómo funciona

### Estado
Todo el estado de un avatar es un objeto (`useAvatar()` → `a`). Se lee con `a.shoulderW` y se cambia con `S.shoulderW(v)` (acepta función), `patch({…})` o `reset()`. Las claves de `a` coinciden con las props de `Face`. La emoción (pose facial) vive aparte en `useEmotions()`. Está pensado para replicarse por avatar (ver «Límites»).

### Cabeza (`headShapes.js`)
Superelipsoide con perfil de anchura `w(y)` definido por **5 puntos de control** (barbilla, mandíbula, pómulos, sienes, coronilla) interpolados con Catmull-Rom. `e = 1` es una esfera y `e → 0` una caja; cada forma tiene su propio intervalo `eRange` que recorre el deslizador «Redondeo». Detalle y valores de las 10 formas en [docs/TIPOS_DE_CABEZA.md](docs/TIPOS_DE_CABEZA.md).

- Malla de 120 anillos × 160 segmentos (~38 000 triángulos), repartidos por longitud de arco (`arcParam`) y con normales de pliegue a π/5.
- `surfaceZ(x, y)` tiene **fórmula cerrada**: ojos, cejas, boca, nariz, mejillas, bigote y barba se apoyan sobre ella y se recolocan solos al cambiar de forma. Cada avatar tiene la suya (viaja por el contexto `Style` de `Face.jsx`, no por una variable global).
- **Ajuste fino:** cuatro deslizadores (Barbilla, Mandíbula, Pómulos, Frente) modifican los cuatro primeros puntos de `w`; la coronilla no es editable.

### Simulación facial (`Face.jsx → useFaceSimulation`)
La pose objetivo se suaviza con un muelle exponencial (`1 − e^(−9·dt)`) y se añaden: parpadeo aleatorio (cada 1,8–5,8 s), habla simulada (`speaking`), respiración (escala ±0,3 %) y micro-movimientos de cabeza. Cuando hay una emoción activa, mover un deslizador pasa a «Pose manual».

### Pose, emociones y reacciones
- 15 parámetros en 5 grupos (ojos, cejas, boca, piel, cabeza y mirada), con rangos en `PARAM_DEFS`.
- Emoción = pose con nombre (solo los parámetros que difieren de `NEUTRAL`): neutral, alegría, tristeza, enfado, sorpresa, miedo, asco, desprecio, pensativo, vergüenza. `emotionPose(e, k)` interpola desde neutral; `k > 1` exagera. Intensidad 0–140 %.
- Reacción = secuencia `{emotion, intensity?, hold, speak?}`: buena noticia, mala noticia, algo te molesta, confusión, incomodidad, mal chiste.

### Pelo (`hair.js`)
Opciones: sin pelo, corto, flequillo, largo, mohicano, voluminoso y coleta, con selector de color.
- **Cascarón** (corto, flequillo, largo, voluminoso, coleta): la malla de la cabeza desplazada a lo largo de sus normales; el grosor depende de la altura respecto a una línea de nacimiento `HAIRLINE[estilo](f)` (f = 1 frente, 0 laterales, −1 nuca). Se hunde `DELTA` (0,025) en la piel y no usa `polygonOffset`, así la línea del pelo no tiene escalones.
- **Cortina** (largo): lámina colgante bajo el cascarón. **Mohicano**: cinta con púas por el meridiano. **Coleta**: cilindro cónico con goma.

### Rasgos (`parts.js` + `Face.jsx`)
Cada catálogo es una tabla de parámetros: añadir un tipo es añadir una entrada.
- **Nariz** (`NOSES`): ninguna, normal, pequeña, aguileña, ancha, larga. Una sola malla: unión suave (`smax`) de cuatro elipsoides (puente, punta, dos alas) con la superficie de la cabeza como campo de alturas. Limitación: sin voladizo bajo la punta.
- **Orejas** (`EARS`): ninguna, normales, pequeñas, grandes, de soplillo, puntiagudas. Pegadas al costado y giradas según la pendiente lateral (acotada a ±0,7 rad). Con pelo largo o voluminoso quedan tapadas.
- **Cejas** (`BROWS`): ninguna, naturales, gruesas, finas, arqueadas, rectas, angulosas, pobladas, monoceja.
- **Ojos** (`EYES`): normales, grandes, pequeños, rasgados, caídos, de gato, de cabra, anime, puntos. Color del iris independiente (desactivado en «puntos»).
- **Boca** (`MOUTHS`): ninguna, normal, finos, carnosos, ancha, pequeña, torcida, dentuda, puchero, línea, rectangular. Color de labios independiente. Los parámetros del tipo se suman a la pose, así que hablar y las emociones funcionan con cualquiera.
- **Bigote** (`MUSTACHES`): ninguno, lápiz, chevron, guía, morsa, Fu Manchú. Una cinta de 44 columnas × 3 filas que sigue `surfaceZ` a `+0,013`, sobre el labio superior (`mouthY + 0,058`). Parámetros: ancho, grosor, arco central, rizo (`curlAbs`) o caída (`droopAbs`) en los extremos.
- **Barba** (`BEARDS`): ninguna, rastrojo, perilla, corta, completa, vikinga. Campo de alturas de 42 × 50 sobre la parte baja de la cara: unión de elipses definidas respecto a la boca (`dcy`) con caída suave; `height` va de 0,010 (rastrojo) a 0,085 (vikinga). Color común con el bigote (`facialHairColor`).
- Límite de barba y bigote: son estáticos (no acompañan a la boca al hablar o sonreír) y solo se han revisado a mano en unas pocas formas de cabeza.

### Cuerpo (`Body2.jsx`)
Cuerpo articulado por secciones elípticas (`loft`) y tubos de revolución (`lathe`), colgado de `head.bottom`. Parámetros (pestaña Cuerpo): anchura y profundidad de hombros, pecho, cintura y caderas; largo de torso y cuello; volumen de extremidades; busto, pectoral, glúteos y abdomen; largo y grosor de brazo, antebrazo, muslo y tibia.
- **Articulaciones:** hombro (levantar, adelantar), codo, cadera (adelantar, apertura lateral) y rodilla; el pie sigue a la pierna. La postura se da en grados (pestaña Posturas); el giro del cuerpo es `poseBodyYaw` (rota la cabeza y el cuerpo juntos, suavizado `1 − e^(−6·dt)`).
- **Acciones:** caminar (velocidad 0,3–2,5) y saludar con cada mano (continuo o N ciclos).
- Límite: no hay huesos ni piel continua; las uniones se tapan con esferas.

### Escenario y fondo (`SceneBackground.jsx`)
Son dos cosas separadas (pestaña **Escena**):
- **Escenario (`STAGES`):** el espacio 3D donde está el avatar. Hoy solo **Suelo**, siempre activo: disco de radio 10 que se desvanece hacia el borde, sombra proyectada y anclaje de los pies.
- **Fondo (`BACKDROPS`):** Oscuro (por defecto), Estudio, Gris suave, Color libre, Transparente y Paramétrico. Los CSS se pintan en `.stage` y escalan las luces; el paramétrico es un shader a pantalla completa (ver [FONDOS_PARAMETRICOS.md](docs/specs/FONDOS_PARAMETRICOS.md); hoy solo el tipo `gradient`). Cambiar de fondo no afecta a las coordenadas.
- Límite: el disco del suelo tiene un color fijo (`#5b6784`) y con fondos claros se ve como una mancha oscura.

### Coordenadas, suelo y anclaje
Detalle completo en [docs/COORDENADAS.md](docs/COORDENADAS.md). Resumen:
- Ejes diestros con **Z arriba** (X derecha, Y hacia dentro); en código se usa Y arriba de three.js y el gizmo solo rotula distinto.
- **Origen del avatar:** el centro de la cabeza. **Escenario:** suelo en Z = 0 (`GROUND_Y` en `ground.js`).
- **Anclaje** (`Body2.jsx`, bloque «anclaje al suelo»): cada fotograma se calcula el punto más bajo del cuerpo y se desplaza el grupo exterior (`lift`) para que toque Z = 0. Cuenta la suela del pie (4 puntos) y esferas de contacto en pelvis, muslos, rodillas, pantorrillas y hombros. Codos y manos no sostienen el cuerpo: si cruzan el suelo, el hombro los abre lateralmente (hasta 1,5 rad). Con el avatar por defecto de pie, la cabeza queda a Z ≈ 5,43 (`REST_HEAD_HEIGHT`).
- **Sombra:** una luz direccional casi nula (intensidad 0,01, mapa de 2048) proyecta sobre un `ShadowMaterial` (opacidad 0,6); `Face` marca las mallas como emisoras de sombra.
- **Posición** (pestaña Posición): X e Y en [−8, 8] y giro en [−180°, 180°]. El avatar se acerca suavemente a la posición pedida (`1 − e^(−5·dt)`, el giro por el camino corto). Muestra la altura Z calculada.
- Límites: no hay física (ni gravedad, ni colisiones entre avatares, ni caídas); la cabeza y el torso no entran en el contacto, así que una pose tumbada los atravesaría.

### Posturas, kata y salsa
- **Posturas** (pestaña Posturas): deslizadores de brazos (levantar −, adelantar, codo) y piernas (adelantar, apertura, rodilla), orientación con atajos de reloj, y diez posturas de partida del karate Jyoshinmon Shorin-Ryu (`stances.js`). Guardar/cargar una postura es un archivo.
- **Kata Ananku** (`ananku.js`): 22 pasos (Yoi, 20 técnicas, Yame) con giro del cuerpo; intervalo 0,5–6 s; avanza en bucle.
- **Salsa** (`salsa.js`): 7 movimientos básicos (Básico, Lateral, Cumbia, Ondulación, Vuelta ▶, Vuelta ◀, Dile que no), cada uno un bucle de 8 pasos a 120–220 BPM (por defecto 170).
- Kata y salsa solo mueven la postura y el giro; no desplazan al avatar por el escenario.
- Kata, salsa y secuencias comparten el reproductor `useStepPlayer`; al empezar una se detienen las otras.

### Secuencias (pestaña Secuencias)
Lista de pasos; cada paso es una postura (con posición opcional) y un tiempo `hold`.
- Se añaden desde la postura actual (**+ Añadir paso**) o desde archivos de postura (**↑ Añadir posturas de archivo…**, varios a la vez, en el orden elegido; se copian dentro de la secuencia).
- Edición: duración, subir, bajar, quitar, **⟳ Actualizar paso**, **Vaciar**. Editar detiene la reproducción.
- Reproducción: Play desde el paso seleccionado, Pausa, ⏮, y opción de bucle. Sin bucle se detiene tras el último paso.
- Las poses se suavizan solas al pasar de un paso a otro (el muelle de `Body2`), así que `hold` incluye el tiempo de la transición.
- Límites: los pasos no incluyen la expresión facial ni acciones (caminar, saludar); no hay interpolación lineal ni curvas de tiempo; la secuencia no se guarda sola (hay que guardarla en archivo).

## Añadir cosas
- **Forma de cabeza:** entrada en `SHAPES` y en `DIM` (`a, b, d`, `w[5]`, `eRange` opcional) en `headShapes.js`; si interviene en el aleatorio, añadir su peso en `W.shape` de `state/randomize.js`.
- **Nariz, orejas, cejas, ojos, boca, bigote, barba:** entrada nueva en el catálogo de `parts.js` (y su peso en `W` de `randomize.js` para el modo aleatorio, salvo bigote y barba que no se aleatorizan).
- **Peinado:** entrada en `HAIRS` y, si es cascarón, en `HAIRLINE` y `THICK` de `hair.js`.
- **Emoción:** entrada en `EMOTIONS` con los parámetros que difieren de `NEUTRAL` (y peso en `W.emo`).
- **Parámetro del avatar:** clave en `makeDefaults()` de `state/avatarState.js` (se guarda sola si no es una acción) y, si afecta al dibujo, prop de `Face`/`Body2`.
- **Panel nuevo:** componente en `panels/` usando `Section`, `Slider` / `AvatarSliders` y `CatalogChips`.
- **Movimiento reproducible:** pasos `{ p:{…}, yaw }` y un `useStepPlayer` (ver `KataPanel`).

## Estado del proyecto

| Pieza | Estado |
|---|---|
| Cara paramétrica, pelo, rasgos, barba y bigote | ✅ implementado |
| Cuerpo articulado (torso, volúmenes, extremidades) | ✅ implementado |
| Suelo, sombra y anclaje al suelo | ✅ implementado |
| Coordenadas y posición del avatar | ✅ un avatar; ver [COORDENADAS.md](docs/COORDENADAS.md) |
| Posturas, secuencias, kata y salsa | ✅ implementado |
| Guardar y cargar (avatar, postura, secuencia, emoción) | ✅ implementado |
| Varios avatares en el escenario | 🔶 preparado (superficie por contexto, estado como objeto); falta una lista de avatares con selección |
| Pivote del giro (p. ej. sobre un pie) | 📝 pendiente |
| Escenarios distintos del suelo | 📝 pendiente (solo existe «Suelo») |
| Fondos paramétricos y geométricos | 🔶 A3.1 y A3.2 hechos (infraestructura 2d y tipo `gradient`); resto en spec ([FONDOS_PARAMETRICOS.md](docs/specs/FONDOS_PARAMETRICOS.md)) |
| Backend FastAPI + puente WebSocket (B0–B3) | 📝 solo spec / plan |
| Avatar FLAME ajustado a fotos (F0–F5) | 📝 solo plan |
