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
| **Barra izquierda** | Pestañas **Rostro** (Cabeza, Pelo, Ojos, Cejas, Boca, Nariz, Orejas, Barba / Bigote), **Cuerpo** (Torso, Volumen, Brazos, Piernas), **Ropa** (Conjuntos, Arriba, Abajo, Calzado, Cinturón) y **Escena** (Escenario y Fondo). |
| **Centro** | Lienzo 3D con órbita (sin desplazamiento lateral, distancia 3.6–45). Insignia con la emoción actual. Ejes de referencia arriba a la derecha. Botón **☰ Archivo** arriba a la izquierda. |
| **Botones del lienzo** | `↺ Base` restaura el avatar, la expresión y el fondo por defecto (y detiene la secuencia). Vista `Cara / Busto / Completo / Escenario` (esta última abarca todo el suelo, para varios avatares). `Típico`, `Variado` y `Libre` generan un avatar aleatorio. |
| **Barra derecha** | Pestañas (3 por fila) **Emociones**, **Posturas**, **Posición** y **Secuencias**. |

### Aleatorio
- **Típico:** distribución normal alrededor de cada forma, picks ponderados, nunca falta ningún rasgo.
- **Variado:** igual, pero pueden faltar pelo, cejas, boca, nariz u orejas.
- **Libre:** todo uniforme al azar, incluido el perfil de anchura.
No toca la barba, el bigote ni el cuerpo.

## Archivos

Todo lo que se guarda en disco está en **☰ Archivo** (y, para posturas y secuencias, también en su pestaña). Todos los archivos son `.json` con `v: 2` (v2: el codo va en **grados**, 0–170; los archivos `v: 1` guardaban el codo como 0–1, donde 1 = 90°, y se convierten solos al cargarlos); al descargar, los espacios del nombre pasan a `_`.

| Qué | Formato | Notas |
|---|---|---|
| **Avatar** | `{ v, name, <aspecto>, <cuerpo>, <postura>, <posición>, pose, emotionId, intensity }` | Claves en `state/avatarState.js` (`SAVED_KEYS`). Al cargar solo se aceptan claves conocidas con el tipo esperado. No guarda las acciones en curso (caminar, saludar). |
| **Postura** | `{ v, type:'posture', name, pose:{arR…kL, twR, twL, hrR, hrL, tb, tl, tt, hy, hh, hp, hl, sp, yaw}, pos?:{x,y,yaw} }` | `pos` solo si se marca «Incluir posición». La altura Z no se guarda. Acepta también el formato antiguo `{ postures:{…} }` (usa la primera). |
| **Secuencia** | `{ v, type:'sequence', name, loop, steps:[{ name, holdMs, pose, pos? }] }` | `holdMs` en milisegundos (50–60 000; por defecto 1000). Los archivos antiguos con `hold` en segundos se siguen leyendo. Los pasos usan el formato de postura. |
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
├─ stances.js               posturas de partida del karate
├─ ananku.js, salsa.js      datos del kata Ananku y de la salsa (sin interfaz por ahora)
├─ state/
│  ├─ avatarState.js        useAvatar(): estado de UN avatar como un único objeto
│  ├─ useEmotions.js        pose facial, emociones propias, reacciones
│  ├─ useStepPlayer.js      reproductor de pasos (secuencias)
│  ├─ sequenceState.js      useSequence() y formato de secuencia
│  ├─ postureFile.js, emotionFile.js   formato de los archivos
│  ├─ randomize.js          aleatorización
│  └─ storage.js            localStorage y descarga/lectura de archivos
├─ panels/                  un componente por panel (FaceTab, BodyTab, SceneTab,
│                           EmotionsPanel,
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
Opciones: sin pelo, corto, flequillo, largo, mohicano, voluminoso y coleta, más seis peinados femeninos; con selector de color.
- **Cascarón** (corto, flequillo, largo, voluminoso, coleta): la malla de la cabeza desplazada a lo largo de sus normales; el grosor depende de la altura respecto a una línea de nacimiento `HAIRLINE[estilo](f)` (f = 1 frente, 0 laterales, −1 nuca). Se hunde `DELTA` (0,025) en la piel y no usa `polygonOffset`, así la línea del pelo no tiene escalones.
- **Cortina** (largo): lámina colgante bajo el cascarón. **Mohicano**: cinta con púas por el meridiano. **Coleta**: cilindro cónico con goma.
- **Peinados femeninos** (marca `f: true` en `HAIRS`, se muestran aparte en la pestaña Rostro): *media melena* (cascarón largo y cortina corta, hasta la barbilla), *largo con flequillo* (la línea de nacimiento baja hasta la frente), *ondulado* (cortina con ondulación radial), *moño* (esfera y goma sobre la coronilla), *dos coletas* (dos colas a cada lado de la nuca) y *trenza* (cadena de 12 segmentos que baja por la espalda). Todos se adaptan a la forma de cabeza; probados en esfera, rectángulo, pirámide, ovalada y corazón. Límites: el pelo no cae con física ni se mueve; la trenza y las coletas son rígidas, y el borde inferior de la cortina es irregular.
- **Peluquería paramétrica** (peinado *Personalizado*, sección «Peluquería» de Rostro): `HAIR_CTRL` en `hair.js` define ~21 parámetros —grosor y volumen de coronilla, línea de nacimiento (frente, sienes, nuca, patillas), raya (profundidad y posición), vuelos del flequillo (tamaño, alcance, altura, caída, curvatura, reparto izquierda/derecha) y melena (largo, apertura, ondulación)— guardados en `hairP` dentro del `.json` del avatar. Hay cinco puntos de partida (`HAIR_PRESETS`). Cualquier cambio activa el peinado. Límites: los vuelos son cadenas de elipsoides (sin rizos), con pelo negro apenas se distinguen del casco, y el pelo es rígido. También existen los peinados fijos *Tupé con mechón* y *Raya al medio con vuelos*.
- **Nariz paramétrica** (`NOSE_CTRL`, `tweakNose` en `parts.js`; estado `noseP`): tamaño, anchura, longitud, proyección y posición vertical para todos los tipos; punta, puente, alas, fosas y suavidad solo en las orgánicas. Los tipos van en dos pestañas: *Orgánicas* y *Pirámides* (punta al frente; punta arriba con arista o con cara al frente). Límite: malla de 72×96, con bordes algo escalonados en pirámides.
- **Ropa** (pestaña propia **Ropa**, `panels/ClothesTab.jsx`; catálogo en `clothes.js`: `TOPS`, `BOTTOMS`, `SHOES`, `OUTFIT_PRESETS`): arriba (chaqueta karategi, camiseta, manga larga, sin mangas), abajo (pantalón karategi, corto, ajustado), calzado (zapatillas, botas), cinturón opcional y un color por prenda; conjuntos Karategi, Deporte, Casual y Desnudo. Estado: `topWear`, `bottomWear`, `shoes`, `beltOn` y los colores, guardados en el `.json`. Son copias infladas de las piezas del cuerpo dentro de los mismos grupos articulados (`Body2.jsx`), así que siguen cualquier postura. Límites: sin solapas ni pliegues, tela rígida, la zona de la cadera se ve algo facetada, sin verificar con patadas altas; falda, vestido y capa no existen (necesitan tela que caiga).
- **Sastrería** (pestaña Ropa → «Sastrería»; `TOPS`, `BOTTOMS`, `TOP_CTRL`, `BOTTOM_CTRL`, `resolveTop`, `resolveBottom` en `clothes.js`; estado `garmentP`): se trabaja por prendas. Camisas, sacos y abrigos: camiseta, sin mangas, manga larga, camisa, chaleco, saco, abrigo y chaqueta karategi. Pantalones: pantalón, ajustado, campana, bombacho, pirata, corto y karategi. Hay también «Saco abierto». Al elegir una prenda se pone y aparecen sus parámetros (a los de abajo se suman: **cuello** —altura y doblado, de cuello alto a cuello de camisa—, **abertura delantera** —profundidad y anchura, en V— y **botones** —número y color—; la abertura recorta la malla de la prenda y los botones se colocan sobre la línea central): arriba, holgura del torso, entallado, largo, cuello alto, hombros al aire, largo de manga (0 sin, 1 codo, 2 muñeca) y holgura en hombro y puño; abajo, holgura de cadera, largo (1 rodilla, 2 tobillo), holgura en el muslo y boca de la pernera. Los ajustes se guardan por prenda en `garmentP[id]` (solo las modificadas) y «Restablecer prenda» vuelve a los valores de fábrica. **Guardar la ropa aparte**: `Archivo` y la pestaña Ropa tienen «Guardar / cargar ropa» (`state/outfitFile.js`, `panels/OutfitFile.jsx`): archivo `{ v: 1, type: 'outfit', name, outfit }` con prendas, ajustes de sastrería (`garmentP`), calzado, cinturón y colores; se valida contra los catálogos al cargar y reemplaza todo el vestuario del avatar. Límites: tubos de revolución (sin solapas cruzadas, bolsillos ni ojales; el cuello es un cono sin forma de pico; la abertura deja ver la piel o el cuerpo, no una prenda interior; los bordes de la abertura son ligeramente dentados), el abrigo largo deja un escalón sobre la cadera y no considera el busto ni el abdomen; todas las prendas de una misma zona comparten el color.

### Rasgos (`parts.js` + `Face.jsx`)
Cada catálogo es una tabla de parámetros: añadir un tipo es añadir una entrada.
- **Nariz** (`NOSES`): ninguna, normal, pequeña, aguileña, ancha, larga. Una sola malla: unión suave (`smax`) de cuatro elipsoides (puente, punta, dos alas) con la superficie de la cabeza como campo de alturas. Limitación: sin voladizo bajo la punta. En la interfaz van en dos pestañas: **Orgánicas** (las anteriores) y **Pirámides** (`group: 'pyr'` en `parts.js`, campo `pyr`): «Punta al frente» (base rectangular, cuatro caras) y «Punta arriba» (silueta triangular, la cresta baja hasta cero en la punta). Aristas vivas, sin fosas, tamaño fijo; sin probar en todas las formas de cabeza.
- **Orejas** (`EARS`): ninguna, normales, pequeñas, grandes, de soplillo, puntiagudas. Pegadas al costado y giradas según la pendiente lateral (acotada a ±0,7 rad). Con pelo largo o voluminoso quedan tapadas.
- **Cejas** (`BROWS`): ninguna, naturales, gruesas, finas, arqueadas, rectas, angulosas, pobladas, monoceja.
- **Ojos** (`EYES`): normales, grandes, pequeños, rasgados, caídos, de gato, de cabra, anime, puntos. Color del iris independiente (desactivado en «puntos»).
- **Boca** (`MOUTHS`): ninguna, normal, finos, carnosos, ancha, pequeña, torcida, dentuda, puchero, línea, rectangular. Color de labios independiente. Los parámetros del tipo se suman a la pose, así que hablar y las emociones funcionan con cualquiera.
- **Bigote** (`MUSTACHES`): ninguno, lápiz, chevron, guía, morsa, Fu Manchú. Una cinta de 44 columnas × 3 filas que sigue `surfaceZ` a `+0,013`, sobre el labio superior (`mouthY + 0,058`). Parámetros: ancho, grosor, arco central, rizo (`curlAbs`) o caída (`droopAbs`) en los extremos.
- **Barba** (`BEARDS`): ninguna, rastrojo, perilla, corta, completa, vikinga. Campo de alturas de 42 × 50 sobre la parte baja de la cara: unión de elipses definidas respecto a la boca (`dcy`) con caída suave; `height` va de 0,010 (rastrojo) a 0,085 (vikinga). Color común con el bigote (`facialHairColor`).
- Límite de barba y bigote: son estáticos (no acompañan a la boca al hablar o sonreír) y solo se han revisado a mano en unas pocas formas de cabeza.

### Cuerpo (`Body2.jsx`)
Cuerpo articulado por secciones elípticas (`loft`) y tubos de revolución (`lathe`), colgado de `head.bottom`. Parámetros (pestaña Cuerpo): anchura y profundidad de hombros, pecho, cintura y caderas; largo de torso y cuello; volumen de extremidades; busto, pectoral, glúteos y abdomen; largo y grosor de brazo, antebrazo, muslo y tibia.
- **Articulaciones:** hombro (levantar, adelantar, y **giro del brazo sobre su eje hombro–codo**, −90…90°, positivo hacia fuera; en los archivos `twR` y `twL`), codo, cadera (adelantar, apertura lateral y **giro de cadera**, la pierna sobre su eje cadera–rodilla, −90…90°, positivo hacia fuera; `hrR` y `hrL` en los archivos) y rodilla; el pie sigue a la pierna. **Tronco** (cuello, torso, pecho, brazos y cabeza giran juntos alrededor de la cintura): inclinación adelante/atrás `poseTorsoBend` (−30…60°, `tb`), inclinación lateral `poseTorsoLean` (−45…45°, `tl`) y giro `poseTorsoTwist` (−90…90°, `tt`); **giro de cadera** `poseHipYaw` (−90…90°, `hy`): gira la pelvis con las dos piernas y el tronco. En todos, + = hacia el lado R (+x). La cabeza sigue los valores suavizados que `Body2` publica en `bendRef`. Los brazos cuelgan rectos en una reverencia si «adelantar» = inclinación. La postura se da en grados (pestaña Posturas); el giro del cuerpo es `poseBodyYaw` (rota la cabeza y el cuerpo juntos, suavizado `1 − e^(−6·dt)`).
- **Acciones:** `Body2` sabe caminar (velocidad 0,3–2,5) y saludar con cada mano (continuo o N ciclos), pero ya no hay controles en la interfaz: la marcha se hace con una secuencia de posturas.
- Límite: no hay huesos ni piel continua; las uniones se tapan con esferas.

### Escenario y fondo (`SceneBackground.jsx`)
Son dos cosas separadas (pestaña **Escena**):
- **Escenario (`STAGES`):** el espacio 3D donde está el avatar. Hoy solo **Suelo**, siempre activo: disco de radio `STAGE_RADIUS` = 25 (`ground.js`) que se desvanece hacia el borde, sombra proyectada y anclaje de los pies.
- **Luz** (pestaña Escena → «Luz»; `src/lights.js`; estado `light` en `App.jsx`, se guarda en el archivo de escena): tabla plana de parámetros como los pisos. Ambiente (intensidad y colores de cielo y suelo), luz principal (intensidad, color, dirección, altura y si proyecta sombra) y relleno (intensidad, color, dirección y altura). Siete puntos de partida (Estudio, Día, Atardecer, Amanecer, Noche, Nublado, Interior cálido); al elegir un cielo o una sala se propone su luz, y se puede cambiar después. La luz principal proyecta la sombra real del avatar (antes salía de una luz cenital fija), así que la sombra sigue su dirección y altura. Cambia respecto a antes: los fondos ya no escalan la luz. Límites: la sombra principal solo recibe sombras el piso (no hay objetos todavía), la dirección de la luz no sigue sola al sol del cielo (los puntos de partida usan una luz de frente para que se vea la cara), una sola luz principal.
- **Objetos** (pestaña propia «Objetos», al nivel de Escena; `objects.js`, `SceneObjects.jsx`, `panels/ObjectsTab.jsx`; spec en `docs/specs/OBJETOS.md`): cada tipo es una receta paramétrica de un catálogo (tabla de parámetros + `build` que devuelve piezas primitivas + `support` con las superficies de apoyo, aún sin uso). Hay treinta tipos (fases O0 a O4), en `src/objectTypes/`: **Animales** (`animals.js`, estáticos y estilizados, de elipsoides, cilindros y conos, mirando a +z: perro y gato —de pie o sentados—, pájaro, conejo, caballo y tortuga; cada uno con su tamaño y rasgos propios como el hocico, las orejas o la cola), **Aparatos** (`devices.js`: televisor con pie o de pared, ordenador de sobremesa o portátil, lámpara, radio, makiwara y saco de boxeo colgado o con base; las pantallas «encendidas» son solo un color más claro, no emiten luz), **Naturaleza** (`nature.js`: pino, árbol de copa redonda, arbusto, roca, tronco —tumbado o de pie como tocón— y flor; las irregularidades salen de una semilla, así que la misma semilla da la misma roca) y **Muebles** (`furniture.js`: silla, mesa, banco, sofá, cama, estantería) y **Estructuras** (`structures.js`: bloque —caja, cilindro, cono, esfera o cuña—, pared con hueco de puerta o ventana, columna, tarima, escalera, valla). Cada objeto tiene posición X/Y, giro, tamaño, altura sobre el suelo, colores y visibilidad; se puede duplicar y borrar (máximo 100). Proyectan y reciben sombra de la luz principal; el seleccionado se tiñe de azul mientras la pestaña está abierta. Límites: no hay selección con clic ni arrastre en el lienzo, y no hay colisión lateral (el avatar atraviesa un respaldo o una pared); los animales no tienen esqueleto ni animación (para moverlos habría que articularlos como el avatar). Cada objeto puede tener hasta tres colores (`color`, `color2`, `color3`: p. ej. pétalos, tallo y centro de la flor). Medidas de referencia: asiento a la altura de la rodilla (1,4) y tablero de la mesa a la cadera (2,9).
- **Apoyo del avatar en los objetos** (E4; `supports.js`, anclaje en `Body2.jsx`): cada tipo declara sus superficies horizontales (`support(p)`: `stand` o `sit`) y `makeSupportFn(objects)` devuelve `(x, z, suelo) → altura del soporte`. El anclaje, que antes subía al avatar hasta que la suela más baja tocara el suelo, ahora compara **cada punto de contacto** (cuatro puntos de cada suela, pelvis, muslos, rodillas, pantorrillas y hombros) con **su** soporte y sube lo que pida el más exigente; sin objetos es idéntico a antes. Así el avatar se mantiene de pie sobre una tarima o un escalón y, con la postura de sentado (piernas adelantadas 90° y rodillas dobladas −90°), se sienta en un banco o una silla. Los codos y antebrazos también se separan si atraviesan un soporte. Límites: solo cuenta la **cara superior**; el cambio de altura al pisar o salir de un objeto es **instantáneo** (sin transición); el avatar no se orienta ni se acerca solo al asiento (hay que colocarlo con X/Y/giro y dar la postura), y la cabeza y la ropa no se comprueban contra los objetos.
- **Varios avatares** (pestaña **Avatares**, `panels/AvatarsTab.jsx`, `state/castFile.js`; spec en `docs/specs/AVATARES.md`): hasta 6 avatares en la escena. Hay un reparto con **un avatar seleccionado**, que es el que editan los demás paneles (Rostro, Cuerpo, Ropa, Posturas, Emociones, Posición, Secuencias); los otros viven en la lista con su estado y su expresión. La pestaña permite añadir, duplicar, borrar, renombrar y cargar un archivo de avatar como nuevo, y el seleccionado lleva un aro azul en el suelo (opcional). Cada avatar se apoya por su cuenta en el suelo y en los objetos y proyecta su sombra. El reparto se guarda en el archivo de escena (`avatars`). Cada paso de una secuencia puede incluir la **expresión facial** (casilla «Incluir emoción»; se aplica al avatar al que pertenece la secuencia), y las **reacciones** también corren por avatar (`state/useReactionPlayer.js`) y siguen sonando al cambiar de selección. Cada avatar tiene **su propia secuencia de posturas** (`state/useCastPlayer.js`: un temporizador por avatar) y la reproduce aunque no esté seleccionado; el panel Secuencias añade «Reproducir todas» y «Parar todas», y la secuencia de cada avatar va en el archivo de escena. «↑ Cargar en todos» (Secuencias → Archivo) y «⎘ Dar esta secuencia a todos» dan la misma secuencia a todos los avatares, con posiciones relativas. Las secuencias admiten **posiciones relativas** (casilla en Secuencias → Reproducir; `placeSteps` en `state/sequenceState.js`): el paso de partida ocurre donde esté el avatar y los demás se desplazan y giran con él, de modo que la misma secuencia lanzada en varios avatares no los superpone. Límites: las secuencias de varios avatares empiezan a la vez pero no están sincronizadas (una coreografía exacta pide una línea de tiempo común); los avatares no colisionan entre sí y el tope de 6 es provisional. Falta seleccionar con clic en el lienzo (A4).
- **Cámara** (pestaña **Cámara**, `panels/CameraTab.jsx`, `cameras.js`, `state/useCameraTrack.js`; spec en `docs/specs/CAMARAS.md`): **encuadres** guardados con «+ Guardar la vista actual» (posición, objetivo y campo de visión de la cámara libre), a los que se vuelve con un movimiento suave; deslizador del campo de visión y las cuatro vistas de fábrica; y un **recorrido** de planos (encuadre, tiempo de llegada y de espera, con bucle) que se reproduce con «▶ Reproducir cámara». «▶ Reproducir escena» lanza a la vez el recorrido y las secuencias de todos los avatares. Todo va en el archivo de escena (`camera`, en coordenadas del escenario, validado al cargar). Límites: la cámara y las secuencias empiezan a la vez pero no están sincronizadas (una toma exacta pide una línea de tiempo común), la cámara no sigue a un avatar, el movimiento entre planos es recto y no hay grabación a vídeo.
- **Guion** (pestaña **Guion**, `src/script.js`, `state/useScriptPlayer.js`, `scriptActions.js`; spec en `docs/specs/GUION.md`): una lista de eventos con tiempo (en pulsos o ms) que dirige la aplicación: aspecto aleatorio de los avatares (cara y cuerpo), ropa, emociones, secuencias, cambios de piso, cielo, sala, luz y fondo por nombre, anillos de objetos y de avatares, y la cámara (órbita continua o en vaivén, encuadres y golpes de zoom). Es JSON de solo datos, va dentro del archivo de escena y se guarda y se carga suelto; es el contrato de eventos para el control por IA. Se **edita en la propia pestaña** (`panels/ScriptTab.jsx`, `panels/CueForm.jsx`, `scriptArgs.js`): añadir eventos con un formulario generado para cada acción, cambiar su pulso, probar uno suelto, capturar la cámara o la emoción actuales, repetir un evento en un rango de pulsos, ritmo (BPM), «desde el pulso», y guardar o cargar el guion. Límites: el editor es una lista (la línea de tiempo visual queda para después), no deshace, el azar no tiene semilla y no hay texto, transiciones ni audio.
- **Herramientas de vídeo** (`tools/`, fuera de la aplicación): `tools/grabar_toma.py` graba una escena a mp4 **fotograma a fotograma** con un reloj falso (fluido aunque el equipo dibuje lento; requiere Playwright y ffmpeg) y `tools/spot/generar_spot.py` genera el spot de presentación de 50 s (`Escena/spot.json`). Ejemplo: `python tools/spot/generar_spot.py && python tools/grabar_toma.py Escena/spot.json --segundos 50 --salida Videos/spot.mp4` (compilar antes con `npx cross-env SINGLE=1 vite build`). Cámara: casilla «Mostrar ayudas de edición» para ocultar los ejes y el aro de selección.
- **Guardar la escena** (pestaña Escena → «Guardar / cargar escena» y menú Archivo; `state/sceneFile.js`, `panels/SceneFile.jsx`): archivo `{ v: 1, type: 'scene', name, stage, floor, light, objects, avatars, camera, script, backdrop: { id, color, background } }`, independiente del avatar. Se valida contra los catálogos al cargar: un tipo de piso, un fondo, un objeto o un parámetro desconocido o fuera de rango se sustituye por su valor por defecto o se descarta (`sanitizeObjects`); un archivo sin `objects` carga una escena sin objetos. Hoy guarda piso, luz, fondo, objetos, avatares (con sus secuencias), la cámara (encuadres y recorrido) y el guion.
- **Piso** (pestaña Escena → «Piso»; `src/floors.js`; estado `floor` en `App.jsx`, aún no se guarda en archivo): catálogo de tipos con tabla de parámetros, como los fondos paramétricos: Liso, Tablero, Tablas de madera, Baldosas, Tatami, Terreno (ruido) y Rejilla, más 12 puntos de partida (madera clara y oscura, tatami, césped, arena, tierra, hormigón, baldosa blanca, losas oscuras, tablero, rejilla, liso). Parámetros comunes: tamaño (radio 8–40), forma (disco o cuadrado), borde (difuminado o cortado), aspereza y sombra. Las texturas son canvas procedurales que encajan al repetirse (sin archivos). Un tipo nuevo = una entrada con `params`, `period` y `draw`. Límites: sin relieve (todo es plano a Z = 0), el borde cortado deja un horizonte duro hasta que se haga la unión con el fondo (fase E6), la sombra se calcula para un solo avatar.
- **Fondo (`BACKDROPS`):** Oscuro (por defecto), Estudio, Gris suave, Color libre, Transparente y Paramétrico. Los CSS se pintan en `.stage` y escalan las luces; el paramétrico es un shader a pantalla completa (ver [FONDOS_PARAMETRICOS.md](docs/specs/FONDOS_PARAMETRICOS.md); hoy solo el tipo `gradient`). Cambiar de fondo no afecta a las coordenadas. **Cielo** (fondo paramétrico, tipo `sky` de `backgrounds.js`; `SkyDome` en `ParametricBackground.jsx`): cúpula de radio 500 que acompaña a la cámara, así que el horizonte queda a la altura del ojo y no hay paralaje. Parámetros: color del cenit, del horizonte y «más allá del piso», bruma, sol (dirección, altura, tamaño, color, resplandor), nubes (cantidad y color) y estrellas; cinco puntos de partida (Día, Atardecer, Amanecer, Noche, Nublado). Límites: no cambia la luz del avatar (la iluminación propia es la fase E1), el borde del piso se difumina hacia el color «más allá del piso» (hay que igualarlo a mano con el color del piso), sin luna con fases ni nubes volumétricas. **Siluetas de horizonte** (parámetro `silhouette` del mismo tipo): Montañas, Colinas, Ciudad (con ventanas encendidas) y Bosque (pinos), de 1 a 4 capas que se velan hacia el color del horizonte cuanto más lejos, con altura, detalle (3–200 accidentes), color, velo y variación; cinco puntos de partida más (Montañas de día y atardecer, Colinas, Ciudad de noche, Bosque al amanecer). Se dibujan en el mismo shader, así que el sol y las nubes quedan detrás. Límites: sin paralaje real (la cúpula acompaña a la cámara), sin iluminación ni reflejo en el piso, los edificios son bloques de ancho fijo y los pinos de una sola forma. **Sala** (fondo paramétrico, tipo `room`; `Room` en `ParametricBackground.jsx` y `walls.js`): paredes de geometría real alrededor del piso, con paralaje al orbitar. Pared lisa, shoji (papel y bastidores), madera o ladrillo; colores de pared y de marco o zócalo, zócalo con moldura (altura 0–6), tamaño de panel, cuántas paredes (solo el fondo, fondo e izquierda, fondo y lados, las cuatro), distancia (14–60), altura (6–60), techo opcional y color del «piso de la sala» que queda bajo el piso. Cinco puntos de partida: Dojo, Sala blanca, Estudio oscuro, Ladrillo y Cabaña de madera. Límites: sin ventanas ni puertas (la pared es una textura plana), sin sombras sobre las paredes, sin iluminación propia de la sala, sobre las paredes se ve el color de fondo oscuro si son más bajas que la vista, y la cámara puede salir de la sala si se acerca a más distancia que las paredes.
- Límite: el disco del suelo tiene un color fijo (`#5b6784`) y con fondos claros se ve como una mancha oscura.

### Coordenadas, suelo y anclaje
Detalle completo en [docs/COORDENADAS.md](docs/COORDENADAS.md). Resumen:
- Ejes diestros con **Z arriba** (X derecha, Y hacia dentro); en código se usa Y arriba de three.js y el gizmo solo rotula distinto.
- **Origen del avatar:** el centro de la cabeza. **Escenario:** suelo en Z = 0 (`GROUND_Y` en `ground.js`).
- **Anclaje** (`Body2.jsx`, bloque «anclaje al suelo»): cada fotograma se calcula el punto más bajo del cuerpo y se desplaza el grupo exterior (`lift`) para que toque Z = 0. Cuenta la suela del pie (4 puntos) y esferas de contacto en pelvis, muslos, rodillas, pantorrillas y hombros. Codos y manos no sostienen el cuerpo: si cruzan el suelo, el hombro los abre lateralmente (hasta 1,5 rad). Con el avatar por defecto de pie, la cabeza queda a Z ≈ 5,43 (`REST_HEAD_HEIGHT`).
- **Sombra:** una luz direccional casi nula (intensidad 0,01, mapa de 4096 sobre ±`STAGE_RADIUS`) proyecta sobre un `ShadowMaterial` (opacidad 0,6); `Face` marca las mallas como emisoras de sombra.
- **Posición** (pestaña Posición): X e Y en [−20, 20] (`STAGE_RADIUS − 5`) y giro en [−180°, 180°]. El avatar se acerca suavemente a la posición pedida (`1 − e^(−5·dt)`, el giro por el camino corto). Muestra la altura Z calculada.
- Límites: no hay física (ni gravedad, ni colisiones entre avatares, ni caídas); la cabeza y el torso no entran en el contacto, así que una pose tumbada los atravesaría.

### Posturas
- **Posturas** (pestaña Posturas): deslizadores de tronco (inclinar adelante/atrás, inclinar de lado, girar), cadera (girar), brazos (levantar, adelantar, codo de 0 a 170°, giro del brazo ±90°) y piernas (adelantar, apertura, rodilla, giro de cadera ±90°), orientación con atajos de reloj, y diez posturas de partida del karate Jyoshinmon Shorin-Ryu (`stances.js`). Guardar/cargar una postura es un archivo.
- **Ejemplo de marcha:** `Postura y posicion/Camina_1.json` a `Camina_8.json` (dos pasos espejados) y la secuencia `Camina.json` (8 pasos de 250 ms, en bucle).
- **Golpes de puño cerrado:** siete secuencias de práctica (oi-zuki, gyaku-zuki, kizami-zuki, age-zuki, mawashi-zuki, uraken-uchi y tetsui-uchi) en `Postura y posicion/Golpes de puno/`; detalle en [docs/GOLPES_DE_PUNO.md](docs/GOLPES_DE_PUNO.md). No hay golpes de mano abierta.
- **Giro de cadera** (`hy`, `Body2.jsx` → `applyHipYaw`): la pelvis y las piernas giran sobre la vertical del pie de apoyo, o del punto medio entre los pies si apoyan los dos (el apoyo de cada pie sale de la altura de su suela). Los pies apoyados conservan posición, rumbo e inclinación por IK numérica (cadera, giro de la pierna, rodilla y pie); el pie libre acompaña a la pelvis. Hombros y cabeza no giran, solo siguen el desplazamiento de la cintura; `tt` (girar torso) se mide respecto al cuerpo. Límites: sin traslado real del peso, el mecanismo no se aplica al caminar y si el pie queda fuera de alcance la pierna se estira.
- **Cabeza** (pestaña Posturas → Cabeza; claves `hh`, `hp`, `hl`): girar ±90° (+ hacia R), asentir ±45° (+ hacia delante) e inclinar de lado ±45° (+ hacia R). Giran sobre el pivote del cuello de `Face.jsx` y se suman al movimiento de las emociones. Se guardan en posturas y secuencias; los archivos anteriores siguen cargando (lo que falta vale 0).
- **Sexo del rostro** (pestaña Rostro → Sexo; clave `sex` de −1 a 1, 0 = neutro y sin efecto; `src/sexMorph.js`): modifica el tipo de rasgo elegido en lugar de sustituirlo. Cabeza: perfil de anchura (mandíbula y barbilla más anchas en lo masculino, más estrechas en lo femenino) y redondeo. Cejas: más gruesas y rectas o más finas y arqueadas. Ojos: algo mayores en lo femenino. Nariz: ±10 %. Labios: más carnosos en lo femenino (+40 %). «Mujer» quita además bigote y barba. Son tendencias generales y se pueden ajustar a mano. Límites: no cambia las orejas, la frente ni el peinado, y los coeficientes son estimaciones a afinar. Los archivos de avatar anteriores cargan como neutros.
- **Velocidad de transición** (pestaña Posturas → Transición; clave `sp`, por defecto 1): multiplica la rapidez con que las articulaciones alcanzan la postura (el suavizado base es de 8 por segundo; con `sp` = 5 llega en unos 150 ms). Se guarda en cada postura, así que en una secuencia cada paso lleva la suya: lenta para preparar y rápida para golpear y recoger. No afecta al giro del cuerpo (`yaw`) ni a la posición. Ejemplo: `Postura y posicion/Secuencias_combate/patada frontal 2.json` (guardia, rodilla, patada, retorno, apoyo).
- **Postura de combate** (`Postura y posicion/Postura_de_combate.json`): pie izquierdo adelante, pies escalonados a la anchura de los hombros, rodillas algo flexionadas, cuerpo girado 45°, tronco ligeramente inclinado y guardia alta (mano trasera junto a la barbilla, delantera adelantada). Valores en grados: piernas 12 / −8, rodillas −20 / −18, brazos 65+95 y 45+120. El avatar no tiene manos ni cuello articulado, así que no se ven los puños cerrados ni la barbilla recogida.
- **Patadas:** siete secuencias de práctica (mae-geri, mawashi-geri, yoko-geri, kakato-otoshi, mikazuki, ura-mawashi y fumikomi) en `Postura y posicion/Patadas/`, que usan el giro de cadera, el giro de torso y la inclinación sobre la pierna de apoyo; detalle en [docs/PATADAS.md](docs/PATADAS.md). No están el ushiro-geri, el ushiro-mawashi ni los saltos.
- **Kata Ananku (propuesta):** 28 pasos con saludo inicial y final y su recorrido, en `Postura y posicion/Ananku/` (archivos de postura y la secuencia `Ananku.json`); detalle y límites en [docs/KATA_ANANKU.md](docs/KATA_ANANKU.md). No es la versión oficial de Jyoshinmon.
- Los datos del kata Ananku (`ananku.js`, 22 pasos) y de la salsa (`salsa.js`, 7 movimientos de 8 pasos) siguen en el código, pero su pestaña se eliminó por solaparse con las secuencias; podrían convertirse en archivos de secuencia.

### Secuencias (pestaña Secuencias)
Lista de pasos; cada paso es una postura (con posición opcional) y un tiempo `holdMs` en milisegundos (mínimo 50). La sección **Tiempo** pone el mismo valor en todos los pasos («Aplicar a todos») y es el valor de los pasos nuevos.
- Se añaden desde la postura actual (**+ Añadir paso**) o desde archivos de postura (**↑ Añadir posturas de archivo…**, varios a la vez, en el orden elegido; se copian dentro de la secuencia).
- Edición: duración, subir, bajar, quitar, **⟳ Actualizar paso**, **Vaciar**. Editar detiene la reproducción.
- Reproducción: Play desde el paso seleccionado, Pausa, ⏮, y opción de bucle. Sin bucle se detiene tras el último paso.
- Las poses se suavizan solas al pasar de un paso a otro (el muelle de `Body2`), así que `holdMs` incluye el tiempo de la transición.
- Límites: los pasos no incluyen la expresión facial ni acciones (caminar, saludar); no hay interpolación lineal ni curvas de tiempo; la secuencia no se guarda sola (hay que guardarla en archivo).

## Añadir cosas
- **Forma de cabeza:** entrada en `SHAPES` y en `DIM` (`a, b, d`, `w[5]`, `eRange` opcional) en `headShapes.js`; si interviene en el aleatorio, añadir su peso en `W.shape` de `state/randomize.js`.
- **Nariz, orejas, cejas, ojos, boca, bigote, barba:** entrada nueva en el catálogo de `parts.js` (y su peso en `W` de `randomize.js` para el modo aleatorio, salvo bigote y barba que no se aleatorizan).
- **Peinado:** entrada en `HAIRS` y, si es cascarón, en `HAIRLINE` y `THICK` de `hair.js`.
- **Emoción:** entrada en `EMOTIONS` con los parámetros que difieren de `NEUTRAL` (y peso en `W.emo`).
- **Parámetro del avatar:** clave en `makeDefaults()` de `state/avatarState.js` (se guarda sola si no es una acción) y, si afecta al dibujo, prop de `Face`/`Body2`.
- **Panel nuevo:** componente en `panels/` usando `Section`, `Slider` / `AvatarSliders` y `CatalogChips`.
- **Movimiento reproducible:** pasos `{ p:{…}, yaw }` y un `useStepPlayer` (ver `SequencePanel`).

## Estado del proyecto

| Pieza | Estado |
|---|---|
| Cara paramétrica, pelo, rasgos, barba y bigote | ✅ implementado |
| Cuerpo articulado (torso, volúmenes, extremidades) | ✅ implementado |
| Suelo, sombra y anclaje al suelo | ✅ implementado |
| Coordenadas y posición del avatar | ✅ un avatar; ver [COORDENADAS.md](docs/COORDENADAS.md) |
| Posturas y secuencias | ✅ implementado |
| Kata y salsa | 🔶 solo datos (`ananku.js`, `salsa.js`); sin interfaz |
| Guardar y cargar (avatar, postura, secuencia, emoción) | ✅ implementado |
| Varios avatares en el escenario | 🔶 preparado (superficie por contexto, estado como objeto); falta una lista de avatares con selección |
| Pivote del giro (p. ej. sobre un pie) | 📝 pendiente |
| Escenarios distintos del suelo | 📝 pendiente (solo existe «Suelo») |
| Escenario compuesto (piso, fondo, luz, objetos, cámara) | 📝 solo spec, sin código ([ESCENARIO.md](docs/specs/ESCENARIO.md)), fases E0–E7 |
| Fondos paramétricos y geométricos | 🔶 A3.1 y A3.2 hechos (infraestructura 2d y tipo `gradient`); resto en spec ([FONDOS_PARAMETRICOS.md](docs/specs/FONDOS_PARAMETRICOS.md)) |
| Backend FastAPI + puente WebSocket (B0–B3) | 📝 solo spec / plan |
| Avatar FLAME ajustado a fotos (F0–F5) | 📝 solo plan |
