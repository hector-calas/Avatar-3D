# Spec — Física y efectos: relieve del suelo, gravedad y proyectiles

> **Estado: propuesta (2026-12-06); hechas (2026-12-08): la caída al vacío y la muerte a −100 (§3) y las islas flotantes con el avatar encima (§7); el resto, sin código.** Ideas surgidas al usar el escenario: crear **lomas y valles** en el suelo, tener **gravedad** y construir un **cañón que dispare**. Es la línea **X** del [roadmap](../../ROADMAP.md). Parte de lo que hay hoy: el anclaje al suelo es **cinemático**, sin motor de física ([coordenadas.md](../../transversal/coordenadas.md)); el suelo es plano (`GROUND_Y = 0`, `ground.js`). Se apoya en [objetos.md](objetos.md), [entorno.md](entorno.md) y el [guion](../produccion/guion.md).

**Criterio de aceptación (primera versión):** un cañón del catálogo dispara una bola que describe una parábola, se ve el fogonazo y el humo, impacta contra el suelo (o una superficie de un objeto) con una nube de polvo, y la acción se puede lanzar a mano y desde el guion con un reloj reproducible.

## 1. Estado actual (lo que ya hay)

- **Anclaje cinemático:** cada fotograma se calcula la altura del soporte bajo las suelas (`supportFn`, `supports.js`: la mayor cara superior bajo el punto, o el suelo) y el avatar se coloca ahí. No cae: se recoloca al instante.
- **Salto y correr:** curvas fijas (`JUMP`/`jumpAt` y `hop` en `gait.js`): duran lo mismo desde cualquier altura.
- **Objetos:** estáticos; `lift` los eleva. Sin colisión lateral ni empujes ([objetos.md](objetos.md) §5).
- **Cámara** (2026-12-06): la órbita del ratón va de 5° sobre el horizonte a 90° (vista cenital), para no entrar bajo la escena ([lienzo.md](../../transversal/lienzo.md)).

## 2. Relieve del suelo (lomas y valles)

- **Mapa de alturas** paramétrico `h(x, z)`: suma de lomas y valles (gaussianas con posición, radio y altura) guardado en el archivo de escena, pequeño como el resto de datos.
- **Cambios necesarios:** malla del suelo con relieve (hoy es un disco plano) con su sombra y material; el suelo base de `makeSupportFn` pasa de `0` a `h(x, z)`; los objetos se asientan sobre el terreno (altura en su posición, o la más alta de su base para los grandes); caminar en pendiente (la IK de los pies ya existe, falta probarla y limitar la pendiente); coordinar con el piso, el fondo y los planos de agua de las escenas río, lago y costa (E6, unión piso–fondo).
- **Límites aceptados:** campo de alturas, sin cuevas ni voladizos; pendiente máxima caminable.

## 3. Gravedad

> **Hecho (2026-12-08), primera parte: caída al vacío y muerte.** El suelo termina en el borde del piso (`onFloor` en `supports.js`: disco de radio `size` o cuadrado de lado 2·`size`). Con **gravedad** activada (`gravity`, por defecto sí; casilla «Gravedad: cae fuera del piso» en la pestaña Avatares), si ningún punto de contacto del avatar tiene soporte (ni el piso ni la cara superior de un objeto) cae con `GRAVITY = 38` u/s² (≈ el salto actual) y la velocidad se anula al volver a tocar soporte (`Body2.jsx`). Si la altura pasa de `DEATH_Y = −100` (`ground.js`) el avatar **muere**: `dead: true`, deja de dibujarse y de actuar pero **sigue en el reparto** («☠» en la lista, botón «☠ Revivir», que lo devuelve al último sitio con suelo o, si ese punto queda fuera del piso, al centro). El guion lo dirige con `avatar.die` y `avatar.revive`. Sin gravedad (o sin el escenario «Suelo») el suelo sigue siendo infinito, como antes. **Límites de esta parte:** un desnivel entre objetos y suelo sigue resolviéndose al instante (sin caída); las estatuas no caen; el salto sigue siendo una curva; el soporte móvil ya existe en su primera versión (las **islas flotantes**, [objetos.md](objetos.md) §«Islas flotantes»: el avatar viaja con la isla que lo sostiene y cae si se aleja); falta el movimiento de otros objetos y que lleven avatares en giro.

- **Qué hay (antes de esta parte):** nada; el salto es una curva.
- **Propuesta:** un estado de **velocidad vertical** por avatar (`v += g·dt`, se anula al tocar el soporte), el salto como impulso inicial y el anclaje igual que hoy, como suelo contra el que se cae. Permite caer desde plataformas y desniveles, y es la base del proyectil y del combate con impacto ([combate.md](../produccion/combate.md)).
- **Pendiente de decidir:** valor de `g` (se ajusta para que el salto actual, altura 1,8 en 0,62 s de vuelo, se vea igual); qué pasa al quitar el objeto bajo un avatar (hoy se recoloca; con gravedad caería).

## 4. Cañón y proyectiles

1. **El cañón como objeto** (fácil): tipo nuevo en `objectTypes/` (junto a los aparatos), con tubo, cureña y ruedas; parámetros de largo, calibre, elevación y giro del tubo; `support(p)` para apoyarse.
2. **El proyectil** (medio): hoy no hay objetos con movimiento propio. Un efecto con estado (posición y velocidad) que avanza cada fotograma con gravedad hasta tocar el suelo o una superficie (`supportFn`); fogonazo, humo (como la hoguera), explosión al impactar y luz puntual breve. Debe usar el **reloj fijo** de la grabación para que la toma sea reproducible.
3. **Quién dispara** (medio): acción de guion `objeto.disparar` con el id del cañón y un botón en el panel del objeto; más adelante, disparar en respuesta a eventos (combate).

**Fuera de la primera versión:** daño o destrucción al impactar (necesita la vida y las ruinas de [conflicto_entre_mundos.md](../../transversal/conflicto_entre_mundos.md)), colisión lateral con objetos y empujar avatares.

## 5. Orden propuesto

1. Cañón + proyectil con gravedad solo para el proyectil + acción de guion (pequeño y vistoso, sirve para rodar).
2. Relieve del suelo y anclaje sobre `h(x, z)`.
3. Gravedad de los avatares, caída y caminar en pendiente.
4. Daño e impacto (cuando exista el combate).

## 6. Decisiones abiertas

- ¿Se empieza por el cañón o por el relieve?
- Si la gravedad de los avatares sustituye la curva del salto o convive con ella.
- Si el proyectil rebota, se clava o desaparece al impactar.
- Cómo se guardan los proyectiles en un guion (evento con instante de disparo; la trayectoria se recalcula).

## 7. Islas flotantes y capturables (idea de producto, 2026-12-08)

**Hecho:** el tipo `island` (suelo flotante que se mueve solo por una trayectoria de semilla, con el avatar encima) — detalle en [objetos.md](objetos.md) §«Islas flotantes». **Hecho (2026-12-08):** el piso puede tener el mismo cuerpo que una isla (Entorno → Piso → Borde → «Isla (con roca)»); el escenario base es entonces una isla grande y lo que se captura es un trozo del mismo material. Si no se quiere ver el borde, el modo «Difuminado (bruma)» lo oculta. **Hecho (2026-12-08): aparición, captura y arsenal local** (`wildIslands.js`, `CaptureController` en `Stage.jsx`, sección «Arsenal» en Objetos; detalle en [entorno.md](entorno.md) «Islas del vacío»): las islas salen solas por semilla y reloj, solo el 15 % es alcanzable de un salto, mantener C las captura y pasan al arsenal; desde allí se colocan. Las otras fases de abajo (venta, coste de revivir, límite de cadencia, arsenal en la nube) siguen sin hacer. **Por hacer:** que el piso-isla se mueva y sea capturable (el avatar principal viviría sobre algo móvil).

**Idea de Héctor (por construir, por fases):**
1. **Archipiélago:** un generador (botón o herramienta de `tools/`) que reparte varias islas con tamaños, velocidades y semillas al azar y con **huecos que a veces llegan a la mitad de lo que alcanza un salto** (≈ 1 u caminando, ≈ 2,7 u corriendo; ver las referencias de [objetos.md](objetos.md)). La separación entre islas será un parámetro en proporción al salto.
2. **Capturar:** el jugador atrapa una isla (propuesta: acercarse y pulsar una tecla) y pasa a su **arsenal** (inventario fuera de la escena; primero un `.json` local, luego la cuenta en la nube). Cada elemento guarda sus parámetros y su semilla.
3. **Colocar:** desde el arsenal se pone la isla, ya quieta o móvil, en cualquier escenario propio como suelo extra, **para ampliar el espacio de construcción**. Hoy una isla colocada cuenta como un objeto de los 100; si cuenta o no contra ese tope y si puede ir fuera del piso queda por decidir.
4. **Vender:** los jugadores podrán vender sus islas. Va en la economía de un solo sentido ([economia.md](../../transversal/economia.md)): se cobra en tokens, que no se cambian por dinero.
5. **Morir y revivir:** quien muere intentando capturar una isla (cae al vacío, §3) **paga para revivir**; el coste de revivir está por decidir.

**Principio acordado:** por ahora no se resuelve la economía. Los jugadores con dinero pagarán por ampliar sus terrenos y los que no tengan dinero podrán ganar espacio capturando islas; quedan por decidir los límites que eviten que las islas hundan la venta de terreno o den ventaja injusta («nada de pagar para ganar», [plataforma.md](../../transversal/plataforma.md)).
