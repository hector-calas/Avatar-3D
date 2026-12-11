# Caminar, correr y saltar: acciones por procedimiento

> **Pestaña `acciones`** (grupo Producción, barra derecha) · panel `panels/ActionsPanel.jsx` · motor `gait.js`, `Body2.jsx`, `Face.jsx`, `state/useWalkKeys.js`.

> **Estado (2026-12-06):** caminar, fases 1–2 de 6 y teclado; **correr** y **saltar** hechos (secciones propias más abajo). Pestaña **Acciones**. El archivo conserva el nombre «Caminar» porque nació como spec del caminar; el motor es común.

Spec del caminar del avatar. Sustituye al ciclo senoidal antiguo de `Body2.jsx` (que no tenía interfaz) y a las secuencias de posturas «Camina» (`Postura y posicion/Camina*.json`), que quedan como **datos de partida** de las curvas.

## Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Caminar, correr y saltar** | `▶ Caminar`, `▶ Trotar`, `▶ Correr` y `▶ Sigiloso` (pulsar de nuevo para parar), `▶ Saltar`, deslizador de Velocidad (0,3–2×), «Controlar con el teclado» y la línea de teclas (W/↑, Mayús+W, Espacio, A D / ←→) |
| **Gestos** | `Saludar` (la rama de saludo de `Body2.jsx`, 3 ciclos), `Reverencia`, `Asentir`, `Negar`, `Señalar` |
| **Posiciones** | `Agacharse`, `Sentarse` y `Levantarse` |
| **Girarse hacia** | Un botón por cada otro avatar del reparto, «Centro (0, 0)» y «Punto 1 de la ruta» |
| **Ruta (ir a puntos)** | `◎ Marcar puntos en el suelo` (clics, hasta 10), lista numerada con ✕, `Vaciar`, `▶ Caminar la ruta` / `▶ Correr la ruta` (o `■ Parar`) «Repetir en bucle» y «Mostrar la trayectoria» |

## Idea
El caminar es una función de una **fase continua** φ (0–1 por ciclo completo = dos pasos). Cada articulación toma su valor de una curva periódica de φ: sin saltos entre posturas ni amplitud recortada por el suavizado, y cualquier velocidad se logra avanzando la fase más deprisa. Código en `src/gait.js` (puro, sin React) y su uso en `Body2.jsx`.

## Estado de las fases de trabajo
1. **Motor del ciclo, en el sitio** — **hecho** (descrito abajo).
2. **Avance real con los pies fijos al suelo** — **hecho** (IK de dos huesos y velocidad calculada; descrito abajo).
3. Giros y destino `(x, y)`. — **giro por teclado hecho** (descrito abajo); **destino `(x, y)` hecho** (2026-12-07, sección «Ruta (ir a puntos)»: puntos con el ratón, hasta 10); faltan los giros suaves durante la marcha con teclado.
4. Suelo, objetos y escaleras (el anclaje `supportFn` da la altura; los pies se colocan en cada peldaño). — **hecho en lo básico** (2026-12-07, sección «Escaleras y pies a distinto nivel»): el cuerpo sube hasta apoyar el pie más alto y la otra pierna se estira hasta SU peldaño; pendiente medirlo a fondo, bajar escaleras largas y ajustar el largo del paso.
5. Interfaz y guion (`avatar.walk`, `avatar.stop`, un paso de secuencia «caminar hasta aquí»). — pendiente.
6. Estilos (paseo, marcha, sigilo, cansado…) como conjuntos de parámetros. — **parcial** (2026-12-07): trotar y sigiloso hechos (sección «Estilos de marcha»); faltan marcha militar, cansado y el resto.

## Fase 1: el motor (lo implementado)
- **Curvas.** Salen de las 8 posturas de `Camina` (una cada 1/8 de ciclo; las claves de apoyo de la cadera y la rodilla están ajustadas, ver la fase 2) unidas con una spline periódica de Catmull-Rom (`periodic`). La pierna y el brazo derechos siguen la curva en φ; los izquierdos, en φ + ½. Valores clave (grados): pierna adelante `16, 14, 0, −10, −20, −15, 15, 25`; rodilla `−5, −28, −14, −10, −15, −45, −65, −20`; brazo adelante `−15, −8, 0, 10, 20, 12, 0, −10`.
- **Qué mueve.** Cadera, rodilla y tobillo de cada pierna; hombro y codo de cada brazo; y un contragiro del tronco (4°, en fase con el brazo que va atrás). El tobillo compensa el 80 % de lo que se inclinan muslo y pierna (`footLevel`) para que el pie no cuelgue en el balanceo. La rodilla se recorta a ≥ 0 (solo se dobla hacia atrás).
- **Velocidad.** La fase avanza `5,5 · walkSpeed` rad/s: a `walkSpeed` 1, un ciclo dura 1,14 s (unos 105 pasos por minuto).
- **Mezcla con la postura.** La marcha es una **capa** sobre la postura: el estado de la postura de cada lado se suaviza aparte (`poseSt` en `Body2.jsx`) y la marcha se mezcla encima con un peso (`gaitW`, smoothstep en 0,4 s) que sube al empezar y baja al parar, sin saltos. Con la marcha activa, piernas y brazos siguen la marcha; tronco, cabeza y cara siguen siendo de la postura (se puede caminar con la cabeza girada o con un gesto). El saludo manda sobre el brazo, como antes.
- **Ajustes** (`GAIT_DEFAULT`): amplitud de la cadera, flexión de la rodilla, balanceo de brazos, codo de reposo y su variación, compensación del tobillo y contragiro. Se pasan como `style` a `gaitAt`; los estilos con nombre llegan en la fase 6.
- **Interfaz de prueba.** Pestaña Acciones → «Caminar»: botón y velocidad (0,3–2×). `walking` y `walkSpeed` siguen siendo «acciones en curso»: no se guardan en los archivos.
- **Comprobado** con capturas de perfil de un ciclo completo a 1/8 de ciclo (reloj controlado): las ocho fases (contacto, apoyo, paso, despegue) se leen bien y las fases 1 y 5 son simétricas.

## Fase 2: el avance con los pies fijos al suelo (lo implementado)
La primera versión hacía avanzar al cuerpo lo que retrocedía el pie de apoyo medido fotograma a fotograma, y **patinaba**: con las posturas originales, el punto de contacto del pie se movía de media 0,02 u por fotograma (≈ 1,2 u/s) hacia delante y hacia atrás mientras tocaba el suelo, y el avance era de 2,6 u/s cuando el paso real pedía unas 3,2. Se rehízo así:

- **Velocidad constante, calculada analíticamente.** `v = recorrido del punto de apoyo en el apoyo / duración del apoyo` (`stanceTravel` y `GAITS.walk.stanceCycles` en `gait.js`): con la cinemática plana de la pierna (muslo, pierna y suela del avatar) se calcula una vez cuánto retrocede el punto de apoyo en el cuerpo del aterrizaje al despegue, y se divide por lo que dura el apoyo (≈ 0,59 ciclos, no medio ciclo: hay doble apoyo). Un error de mi primera fórmula fue usar medio ciclo, que hacía el cuerpo un 19 % demasiado rápido. Se adapta sola a cada avatar (`thighLen`, `shinLen`, tamaño del pie) y escala con `walkSpeed`. A `walkSpeed` 1: **3,2 u/s** (0,50 alturas por segundo) y paso de unas 1,8 u.
- **Cada pie, fijo al suelo mientras apoya** (`Body2.jsx`, bloque «marcha con los pies fijos al suelo»). La fase de apoyo de cada pierna sale del ciclo (`stanceWeight`: aterriza en φ ≈ 0,92 y se suelta hacia 0,52–0,56 del ciclo siguiente). Al aterrizar, el punto de apoyo del pie (media de los puntos de la suela ponderada por lo cerca que están del suelo, `exp(−Δy/0,08)`) queda como **objetivo fijo en el mundo**; como el cuerpo avanza `dz` por fotograma, el objetivo retrocede `dz` en el cuerpo. Una **IK analítica de dos huesos en el plano sagital** (ley de cosenos; cadera y rodilla; `thH`, `thK`) lleva el tobillo hasta ahí manteniendo su altura (de la altura se ocupa el anclaje al suelo). Se mezcla con el peso `apoyo × mezcla` para que el arranque y la parada sean suaves.
- **Ajuste de las posturas de partida** (`GAITS.walk.keys` en `gait.js`). En las posturas originales de «Camina» el pie delantero aterrizaba en φ ≈ 0,85 y seguía avanzando respecto al cuerpo (0,5 u) antes de retroceder, algo incompatible con fijarlo al suelo. Se cambiaron las claves de apoyo (cadera 0–3 de `25, 15, 0, −15` a `16, 14, 0, −10`; rodilla 0–2 de `−5, −25, −8` a `−5, −28, −14`; el resto igual). Con ellas el pie aterriza en φ ≈ 0,92 y retrocede desde ese instante (simulado: avance estando apoyado 0,000 u y desviación de un movimiento uniforme de 0,09 u). Los archivos `Camina*.json` no se tocan.
- **Dónde está.** `Body2.jsx` calcula y comunica el avance con `onAdvance(dx, dz)` (en el mundo, según hacia dónde mira el cuerpo). `Face.jsx` lo suma a la posición que muestra (`placeCur`, tope ±60) y **mientras camina no se acerca a la posición del estado**: el estado la sigue (`onWalkMove(x, y, yaw?)` unas 4 veces por segundo y al parar; `Stage.jsx` lo traduce en `avatarX`/`avatarY`).
- **Medido** (escena de prueba, cámara lateral, reloj controlado, registrando el punto más bajo de cada pie fotograma a fotograma): en marcha plena el deslizamiento medio de un pie que toca el suelo baja de **0,032 a 0,003 u por fotograma** (de ≈ 1,9 a ≈ 0,2 u/s, un 6 % de la velocidad del cuerpo); el pie más bajo (el que fija el suelo) no se mueve (0,000–0,001 u por fotograma) salvo un fotograma al cambiar de pie. Al parar, la posición no salta (0,003 de diferencia) y el estado coincide con ella.

## Límites de la fase 2
- **Arranque y parada.** Mientras la marcha se mezcla con la postura (0,4 s) las piernas aún no son de la marcha y quedan deslizamientos de unos 0,015–0,023 u por fotograma (en total, unos 0,5 u por arranque o parada): no hay un «paso de cierre» que junte los pies.
- **Pierna al tope.** En la segunda mitad del apoyo la pierna trasera llega a su máxima extensión (la rodilla en 0,09 rad): ahí empieza el despegue y el talón se levanta; el pie delantero toma el suelo en φ ≈ 0,92. Un fotograma de deslizamiento (0,06 u) en el cambio de pie.
- **Solo en el plano sagital.** La IK ajusta cadera y rodilla; no corrige el desvío lateral ni gira los pies, y no hay giro de pelvis (necesitaría IK con giro).
- **Solo hacia delante** y en línea recta: el rumbo es el del avatar. Si se cambia el giro mientras camina, el rumbo cambia con el suavizado del giro.
- **Altura:** el anclaje sube el cuerpo por las escaleras y, desde el 2026-12-07, el pie plantado más bajo se estira hasta su peldaño (sección «Escaleras y pies a distinto nivel»); queda sin medir a fondo.
- **Sin colisiones:** el tope es ±60; no se tiene en cuenta el borde del piso ni los objetos (se atraviesan).
- **El paso es corto.** Unas 1,8 unidades por paso son 0,28 de la altura del avatar (un paso humano ronda 0,4) y a velocidad 1 da unas 3,2 u/s (0,5 alturas por segundo; un paseo normal, unas 0,8). Sale de la amplitud de cadera y rodilla de las posturas de «Camina»; alargarlo es un ajuste de estilo (`legSwing`, fase 6).
- **Ritmo, no amplitud:** `walkSpeed` acelera el ciclo (y el avance, a lo que pida el paso), pero la amplitud del paso es la misma; a 2× son unos 6,4 u/s con 210 pasos por minuto.

## Fase 3 (parte 1): teclado para caminar y girar (lo implementado)
- **Teclas** (`src/state/useWalkKeys.js`), control tipo «tanque», relativo al propio avatar seleccionado: **W** o **↑** camina mientras se mantenga pulsada; **A** o **←** gira a su izquierda y **D** o **→** a su derecha (100° por segundo, `TURN_DEG_S` en `Face.jsx`); se pueden combinar (caminar girando traza un arco). Soltar todo, cambiar de avatar o perder el foco lo detiene. No actúa al escribir en un campo de texto ni con Ctrl, Alt o Meta (así no pisa Ctrl+Z / Ctrl+Y). Casilla «Controlar con el teclado» en Acciones → «Caminar» (activa por defecto).
- **Cómo.** Caminar pone `walking` del avatar (como el botón); girar escribe `control.current.turn` (−1, 0, 1), que `Face.jsx` convierte en giro continuo de su rumbo y no se acerca al giro del estado mientras gira: igual que con la posición, es el estado quien lo sigue (`onWalkMove(x, y, yaw)`, unas 4 veces por segundo y al parar, con el giro solo si se giró con el teclado). El rumbo de la marcha es el del avatar, así que el arco sale solo. Girar sin caminar gira el cuerpo entero en el sitio, sin mover los pies.
- **Comprobado** con teclas mantenidas y reloj controlado: W 3 s avanza unas 7,2 unidades; D 0,9 s gira 90° a la derecha; W con el rumbo nuevo avanza en la dirección nueva sin deriva lateral; ↑ y ← juntas trazan un arco.

## Ruta: ir a puntos (lo implementado, 2026-12-07)
Pestaña **Acciones** → «Ruta (ir a puntos)»: «◎ Marcar puntos en el suelo» activa un modo en el que **cada clic en el suelo añade un punto** (hasta `MAX_ROUTE` = 10, redondeado a 0,1 u; arrastrar para orbitar no cuenta); la lista numerada permite quitar puntos (✕) y «Vaciar»; «▶ Caminar la ruta» / «▶ Correr la ruta» (o «■ Parar»), «Repetir en bucle» y «Mostrar la trayectoria» (casilla, marcada por defecto: desmarcada se ocultan aros y línea, también mientras recorre la ruta, para rodar sin ellos; al marcar puntos se ven siempre).
- **Estado** (acciones en curso, no se guardan en el archivo del avatar): `route: [{ x, y }]`, `routeI` (punto al que va), `routeLoop`, `routing` (sigue la ruta mientras `walking`). `Stage.jsx` pasa a `Face` el destino (`goTo = route[routeI]` solo si `routing` y `walking`); `Face.jsx` gira el rumbo hacia él con suavizado (constante 1/8 s; rumbo = `atan2(dx, −dy)`, porque y del escenario = −z del mundo) y el avance lo sigue dando el pie de apoyo. A menos de `GOTO_RADIUS` = 0,3 u avisa con `onArrive`; `arrivePatch` pasa al siguiente punto y, tras el último, vuelve al primero (bucle) o se detiene.
- **Dibujo** (`Stage.jsx`): `RoutePlane` (plano invisible a ras de suelo que recoge los clics) y `RouteMarkers` (aros numerados y línea discontinua desde el avatar; el punto actual en amarillo mientras va). Se ven al marcar y, si la casilla está marcada, también después y mientras recorre la ruta. El modo de marcar se apaga al ir a otra pestaña.
- **Cancelar.** W (o soltarla) y «■ Parar» cancelan; A y D pausan la persecución mientras se mantienen.
- **Comprobado** (Playwright, 4 clics y «Caminar la ruta»): pasa por los puntos (0; −16,5), (−4,6; −10,9) y (−3,3; −0,3) y se detiene en el último, sin errores en consola.
- **Límites.** Se gira andando, trazando un arco; no esquiva objetos; la ruta no se guarda en archivos (falta guardarla con la secuencia o el guion y elegir puntos por nombre o `target`, P0); los clics sobre un objeto o avatar los recogen ellos; sin pausa ni acción en cada punto.

## Estilos de marcha (lo implementado, 2026-12-07)
Botones **▶ Trotar** y **▶ Sigiloso** junto a Caminar y Correr (`gait: 'jog' | 'sneak'`, acción en curso, no se guarda; el teclado sigue siendo caminar y correr).
- **Trotar** no tiene claves propias: es una mezcla de caminar y correr (`runW` de `Body2.jsx` apunta a `JOG_RUNW` = 0,6 de `gait.js`, así que cadencia, zancada, balanceo y vuelo salen interpolados).
- **Sigiloso** es la marcha de caminar con una capa de agachado: cadera +0,5 rad, rodilla +0,95 rad y tronco +0,3 rad (`SNEAK_HIP`, `SNEAK_KNEE`, `SNEAK_LEAN`; `sneakW` suaviza la entrada y salida en 0,2 s) y al 60 % de la velocidad (`SNEAK_SPEED` en `Stage.jsx`).
- **Comprobado** con capturas de perfil: el trote se ve como un trote (brazos doblados, inclinación, pasos largos) y el sigiloso con las rodillas flexionadas y el tronco adelantado. **Límites:** la mezcla del trote no se ha medido (deslizamiento de pies); el sigiloso no cambia el largo del paso.

## Escaleras y pies a distinto nivel (lo implementado, 2026-12-07)
En la IK de los pies plantados (`Body2.jsx`) cada pie calcula cuánto tendría que subir el cuerpo para apoyar su suela en SU soporte (`supportFn`: suelo, peldaño u objeto); el cuerpo sube hasta apoyar el pie más alto (el anclaje de siempre) y el otro, si está plantado, **estira la pierna** lo que falta (`stepDrop`, suavizado en ~1/18 s, tope `STEP_REACH` = 1,4 u; no actúa durante el salto).
- **Comprobado:** una escalera de 6 peldaños de 0,7 u (yaw 180°, tecla W): sube peldaño a peldaño con un pie apoyado en el escalón; en llano el comportamiento no cambia (la ruta de prueba da los mismos puntos).
- **Límites:** solo mientras camina o corre; no corrige el largo del paso ni anticipa el escalón (el pie solo se adapta al plantarse); no se midió el deslizamiento de los pies; bajar una escalera larga y los bordes de los objetos no se probaron.

## Gestos y posiciones (lo implementado, 2026-12-07)
Secciones **Gestos** y **Posiciones** de la pestaña Acciones. Datos en `src/gestures.js` y reproductor `src/state/useGestures.js` (`run(id, gesto)`, `cancel(id)`, un temporizador por avatar).
- **Cómo son.** Un gesto es una lista de pasos `{ ms, pose }` en el formato corto de las posturas (`tb`, `hh`, `hp`, `afR`…). Cada paso se **suma** a la postura que el avatar tenía al empezar (solo cambia lo indicado) y el muelle de `Body2` suaviza el movimiento (`sp`: velocidad de transición). Al terminar se restaura la postura de antes, salvo los de `stay: true` (agacharse, sentarse, levantarse).
- **Catálogo:** `bow` (reverencia: tronco 40°, 1,35 s), `nod` (asentir: 2 cabeceos de 20°), `shake` (negar: 2 giros de ±35°), `point` (señalar: brazo derecho adelante 85°, 1,5 s), `crouch` (agacharse: muslos 70°, rodillas −125°, tronco 20°), `sit` (sentarse: muslos 90°, rodillas −90°) y `rise` (levantarse: pose de reposo). «Saludar» no es un gesto de este módulo: lanza el saludo que ya tenía `Body2` (`waving`, 3 ciclos).
- **Sentarse** se apoya en los objetos por el anclaje de siempre: con una silla debajo, el avatar queda sentado en ella; sin silla, sentado en el aire (la pose es de silla). **Comprobado** con una silla del catálogo (perfil: nalgas sobre el asiento, piernas colgando) y con capturas de frente y de perfil de agacharse y levantarse.
- **Límites.** Lanzar otro gesto mientras hay uno en curso restaura antes la postura de partida; no hay «sentarse en el suelo» ni «tumbarse»; no se prueba que pase bien mientras el avatar camina (la marcha manda sobre piernas y brazos); los gestos no llevan expresión facial; se lanzan desde el guion con `avatar.gesture` (2026-12-07).

## Girarse hacia alguien o algo (lo implementado, 2026-12-07)
Sección **Girarse hacia**: botones por cada otro avatar del reparto, «Centro (0, 0)» y «Punto 1 de la ruta». El avatar **gira en el sitio** hasta mirar a ese punto y se detiene (`turnTo: { x, y }`, acción en curso: `Face.jsx` convierte el rumbo con el mismo `atan2(dx, −dy)` que la ruta, a 240°/s como máximo y con suavizado, y avisa con `onTurned` al quedar a menos de 1,5°). **Comprobado:** desde (4,6; −10,9) hacia el centro gira a −157°, el rumbo calculado. **Límites:** mira a donde estaba el otro avatar al pulsar (no lo sigue), gira sin mover los pies (sin pasos de giro) y la cabeza no se adelanta al cuerpo.

## Correr (lo implementado)
Es otro modo del mismo motor (`GAITS.run` en `src/gait.js`), no un motor aparte. Pestaña **Acciones** → «Caminar y correr» (botones ▶ Caminar y ▶ Correr con el mismo deslizador de velocidad) y **Mayús + W** con el teclado (`gait: 'walk' | 'run'` es una acción en curso: no se guarda en los archivos).
- **Qué cambia respecto a caminar.** Cadencia de 9 rad/s (ciclo de 0,70 s frente a 1,14 s); zancada mayor (cadera +30°/−26°) con la rodilla flexionada al apoyar (−55°) y recogida casi hasta el glúteo al pasar la pierna (−115°); brazos con el codo a ~85° y balanceo de ±40°; contragiro del tronco de 10° e **inclinación del tronco hacia delante de 9°** (`lean`, que sigue también la cabeza); pie algo menos plano (`footLevel` 0,7).
- **Apoyo y vuelo.** Cada pie apoya ~0,40 del ciclo (caminar, 0,59) y entre el despegue de uno y el aterrizaje del otro (~0,13 del ciclo) no hay ningún pie en el suelo. En ese vuelo el avatar se eleva en arco, `hopAt`: 0,12 u de pico (seno) encima del anclaje al suelo, que sigue calculándose sin el salto (se resta el del fotograma anterior). Es una amplitud **elegida a ojo**, no física.
- **Avance.** Misma mecánica que al caminar (velocidad constante y pies plantados con IK), con los parámetros de cada modo: paso ≈ 2,2 u y unas 8–9 u/s a velocidad 1 (≈ 1,3 alturas por segundo, un trote).
- **Pasar de uno a otro.** `runW` (0–1) se acerca a 0 o 1 con constante de 1/6 s y mezcla los ángulos, la cadencia y la velocidad; el apoyo toma los parámetros del modo más cercano.
- **Medido** (Playwright, 3 ciclos, punto más bajo de cada pie): deslizamiento medio de un pie en el suelo 0,010 u por fotograma (≈ 7 % de la velocidad; con el arranque de 0,4 s incluido), máximo 0,077 (relevo de pies); 18 % de los fotogramas con los dos pies en el aire.
- **Límites.** Las claves se ajustaron con la cinemática plana, a ojo en una tira de perfil; el paso lleva un tobillo muy por delante al aterrizar. No hay inercia de arranque (la mezcla dura 0,4 s) ni inclinación lateral en las curvas. Altura del salto y paso no escalan con la velocidad.

## Saltar (lo implementado)
Acción de un solo disparo: **Espacio** o el botón ▶ Saltar de Acciones (`jump` es una marca de tiempo del último salto pedido: cada valor nuevo lo dispara; no se guarda en los archivos). Perfil en `src/gait.js` (`JUMP`, `jumpAt`) y aplicado en `Body2.jsx`.
- **Fases** (1,14 s en total): agacharse 0,22 s (cadera −52°, rodilla 92°, brazos atrás, tronco 20° adelante), impulso y vuelo 0,62 s (piernas estiradas, brazos arriba, rodillas recogidas en la cima), amortiguación y recuperación 0,30 s. Son siete claves con interpolación suave y un peso `w` que mezcla el salto con lo que haga el cuerpo.
- **Altura.** 1,8 u de pico (≈ 0,28 alturas), en parábola sobre el anclaje al suelo (el mismo mecanismo que el vuelo de la carrera: se resta el arco del fotograma anterior antes de anclar). Con g ≈ 36 u/s² el vuelo dura 0,63 s. Valores elegidos a ojo.
- **En marcha** se salta casi sin agacharse (`startMovingS`) y el avance sigue por el aire: durante el salto no se plantan los pies. No se puede lanzar otro salto hasta acabar el actual.
- **Límites.** Misma altura siempre (no depende de la velocidad ni de cuánto se mantenga la tecla); el salto no aterriza en un objeto más alto de forma especial (el anclaje lo apoya donde caiga, pero el arco no se corrige); sin giro en el aire.

## Límites de la fase 3 (teclado)
- **Control relativo al avatar, no a la cámara:** «derecha» es la derecha del avatar (si mira a la cámara, es la izquierda de la pantalla). Un modo relativo a la cámara queda por decidir.
- **Solo hacia delante** (no hay marcha atrás ni de lado) y **una sola velocidad** (la del deslizador; Mayús corre, falta una tecla para ir despacio).
- **Las flechas con un deslizador enfocado** giran al avatar en lugar de mover el deslizador; se puede desactivar con la casilla.
- **Solo el avatar seleccionado** se controla con el teclado.
- **Girar sin caminar** no gira con pasos.

## Límites de la fase 1
- **Sin pelvis.** No hay giro ni inclinación de la pelvis (necesitan la IK del pie apoyado, fase 2); el giro de cadera de la postura se anula mientras camina.
- **Sin botes ni balanceo lateral** propios: en el escenario «Suelo» el anclaje de los pies produce un vaivén vertical natural.
- **Misma amplitud a cualquier velocidad:** `walkSpeed` solo cambia el ritmo, no el largo del paso (la carrera es otro modo, ver «Correr»).
- **Un solo estilo por modo** (caminar, el de «Camina»; correr, hecho a mano): los estilos con nombre llegan en la fase 6.

## Otras acciones previstas (catálogo, sin código)
Lista hablada el 2026-12-06 de acciones que cabrían en la pestaña Acciones; cada una tiene su ciclo o trayectoria propia y reutiliza el motor de fase de `gait.js`. Ordenadas por lo que cuestan:

- **Desplazamiento:** ir a un punto o a un avatar (destino (x, y), fase 3); caminar hacia atrás y de lado; trotar, andar sigiloso y marcha militar (estilos de la fase 6); subir y bajar escaleras con los pies adaptados (fase 4); gatear y nadar (más lejos; nadar encaja con las escenas de río y lago).
- **Cambios de altura:** agacharse y levantarse; sentarse y levantarse (se apoya en los objetos, E4); tumbarse, caerse y levantarse del suelo; trepar (cuando existan escaleras de mano).
- **Gestos con principio y fin** (hoy se hacen a mano con secuencias): saludar con la mano (la rama de saludo ya existe en `Body2.jsx`), reverencia, asentir y negar, encogerse de hombros, señalar; aplaudir y levantar los brazos; **girarse hacia alguien**, muy útil con varios avatares.
- **Combate:** golpes, bloqueo y esquiva; ver [combate.md](combate.md).
- **Con objetos:** sentarse en una silla, apoyarse en una pared, calentarse en la hoguera, subir a un caballo o un vehículo; coger y soltar (el avatar no tiene manos: solo llevar un objeto pegado al cuerpo).

**Recomendación de orden (2026-12-07): primer bloque hecho** — girarse hacia alguien, sentarse y levantarse, saludar, reverencia, asentir y negar, señalar, agacharse, estilos de marcha (trotar y sigiloso) y escaleras con los pies adaptados; falta medirlo todo con rigor y llevarlo al guion. Todas deben poder lanzarse también como eventos del guion con un `target` ([produccion_de_video.md](produccion_de_video.md)).
