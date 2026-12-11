# Spec — Montaje sin gravedad, formas curvas y piezas de ejemplo

> **Estado (2026-12-11): F0 hecha (§1: gravedad de objetos apagable y marca «Fijo») y F1 hecha (§2.2: el Torno) y F2 hecha (§2.3: el Casco) y F3 hecha (§2.4–2.6: Tubo, deformadores del bloque y Forma redondeada) y F4 hecha (§3: las seis piezas de ejemplo con su registro de montaje) y F5 hecha (§5: la tarjeta «Tus objetos»); F6 pendiente.** Amplía el catálogo de objetos de [objetos.md](objetos.md) con tres cosas: poder **montar sin que caiga lo que aún no está apoyado**, **tipos de objeto con curvas** (torno, casco, tubo, deformadores, redondeado) y **seis piezas de ejemplo** que las usan (iglesia, templo, galeón, cohete, biplano y un objeto abstracto), más la exposición «Tus objetos» de la [página de inicio](../../transversal/pagina_de_inicio.md). Las cifras (rangos, número de objetos, tiempos) son **estimaciones a ajustar** al construir cada fase.

## 0. Decisiones tomadas y su motivo
| Decisión | Motivo |
|---|---|
| **Sin booleanas** (unión, resta, intersección de mallas) | Piden una biblioteca nueva, un formato de árbol de operaciones y complican el apoyo del avatar. Los huecos por tipo (como ya hace la pared) cubren los casos de los ejemplos. Se reabre solo si los jugadores lo piden (§4) |
| **No se inclina el objeto entero** (solo `yaw`) | Apoyo (`supports.js`), gravedad, anclaje del avatar y arrastre suponen superficies horizontales (§1.3). Las **partes** de un tipo sí pueden ir inclinadas (`rot`), y los tipos curvos ofrecen un parámetro `eje` para ponerse tumbados |
| **Curvas como tipos nuevos del catálogo**, con parámetros | Un tipo es una tabla de parámetros: se guarda, se sanea y entra en piezas, planos y registros sin cambiar los formatos |
| **El galeón se hace primero con el casco paramétrico** (2026-12-11) | Se ve qué tal queda antes de decidir si hace falta un editor de secciones |
| **Categorías existentes** en lugar de «Curvas» (2026-12-11) | Se prueba con el uso y se decide después |
| **Marca «Fijo» por objeto: sí** (2026-12-11) | Sin ella no se puede hacer, por ejemplo, un escenario con un avión volando con la gravedad activa |
| **Orden: gravedad → torno → casco → resto** | El torno da el cohete y mejora la avioneta; el casco es lo que hace que el galeón se vea bien |
| **El apoyo de una forma curva es una superficie plana aproximada** | Se conserva el modelo actual de `supports.js`: un barco curvo tiene una cubierta plana caminable, no un suelo curvo |

## 1. Montaje sin gravedad (hecho, F0)

**Implementado:** `objGravity` en el estado de `App.jsx` y en el archivo de escena (`sceneFile.js`; se escribe solo si es `false`), casilla «Gravedad de los objetos» en Objetos → En la escena, botón «Fijar» / «📌 Fijo» en la ficha, campo `fixed` (`objects.js`, `buildLog.js`, `gravity.hasGravity`), y la suelta al encender (`gravity.js`: `snapshotObjects`, `releaseSet`, `countFalls`, parámetro `release` de `stepGravity`; `Stage.jsx`: props `objGravity`, `release`, `onReleased`). Verificado con node (lógica) y con Playwright: apagada no cae nada y se puede dejar a 7 de altura; al encender avisa («1 objeto(s) bajarán… y 0 caerán al vacío») y baja a 0; con «Fijo» no avisa y se queda a 7; «Cancelar» deja la gravedad apagada; el archivo de escena lleva `objGravity: false` solo cuando está apagada y al cargarlo la casilla queda como estaba. **Lo que se suelta al encender** es lo nuevo o lo que cambió de x, y o altura desde que se apagó (`releaseSet`); lo que no se tocó conserva su comportamiento (una lámpara colgada de una escena hecha sigue colgada). Una escena cargada con la gravedad apagada toma su foto al cargarse. **Límite:** la cabecera del registro guarda `objGravity: false` (`makeLog`, `parseLog`), pero **reproducir** un registro todavía no apaga la gravedad.

### 1.1 Cómo es hoy (valores reales de `gravity.js` y `Stage.jsx`)
- Cada 0,25 s (y al cambiar la lista o el apoyo) `stepGravity` mira qué objetos estaban **apoyados** (`rest`: base a menos de `TOL = 0,06` de su `lift`) y se quedaron sin apoyo: bajan al siguiente apoyo, o salen al vacío y se dibujan como «fantasmas» que caen.
- **Se quedan:** lo suspendido a mano (`lift` > `TOL` sin apoyo debajo, o ya así al cargar), estatuas, tipos con movimiento (islas) y tipos con `noGravity`.
- **Caen:** lo recién colocado o movido a `lift ≤ TOL` sobre el vacío.
- La gravedad se **pausa mientras se mantiene G**. Los cambios por gravedad pasan por `settleObjects`: sin historia de deshacer y sin registro.

Por eso hoy se puede ensamblar en el aire, pero solo subiendo cada pieza con Z; lo que se deja a ras sobre el vacío cae.

### 1.2 Propuesta
- **Interruptor «Gravedad de los objetos»** en la pestaña Objetos, guardado en el archivo de escena (`objGravity`, se omite si es `true`; sin el campo, activada, así que las escenas anteriores no cambian). Apagado: no se dibuja `GravityController` (como la opción `noGravity` que ya recibe `Stage.jsx`), nada cae y se puede montar flotando.
- **Al volver a encenderla**, aviso previo: «N objetos sin apoyo caerán» (un `stepGravity` en seco que cuenta `lands` y `lost`, sin aplicar). Con «Cancelar» se queda apagada.
- **Marca «Fijo»** por objeto (`fixed: true`; la ficha del objeto, al lado de «Visible»): `stepGravity` lo salta, así algo puede quedarse colgado con la gravedad activa (un móvil, un letrero). `sanitizeObjects` la conserva; es un campo más de los que recoge `diffOps` (clave `fixed` en `SIMPLE`).
- **Registro de construcción:** el interruptor es un ajuste de la escena, no un paso. La cabecera del registro guarda `objGravity: false` cuando se grabó sin gravedad, para que reproducirlo dé el mismo resultado. `parseLog` ignora el campo si no está (los 59 registros de `Registros/` siguen igual).
- Límite: montar con precisión sin gravedad pide **ayudas de alineación** (imán a caras y aristas), que quedan fuera de esta spec.

### 1.3 Por qué no se inclina el objeto entero
Un objeto guarda posición, `lift`, `yaw` y escala, y el dibujo aplica solo ese giro (`rotation={[0, yaw, 0]}` en `SceneObjects.jsx`). `supports.js` describe cada superficie como un rectángulo o círculo **horizontal** con una altura; la gravedad usa cinco puntos de esa superficie; el avatar ancla los pies a esa altura; el arrastre mueve en el plano del suelo. Inclinar exigiría alturas sobre un plano, pies que siguen la pendiente y controles nuevos. Si hiciera falta solo como decoración, se podrían añadir `pitch` y `roll` **visuales** (sin efecto en el apoyo): decisión aparte.

## 2. Formas curvas

### 2.1 Cómo se añaden
- Archivo nuevo `src/objectTypes/curved.js`. **Categorías (decisión 2026-12-11): no se crea «Curvas» por ahora**; se reparten en las existentes y se decide con el uso: Torno, Tubo y Redondeado en *Estructuras*, Casco en *Vehículos*, y los deformadores como parámetros del Bloque. Cada tipo sigue el formato actual: `cat`, `label`, `colors`, `params` (con `range`, `bool`, `select`; los parámetros con `showIf` se ocultan según otro), `build(p)` → partes y `support(p)` → superficies.
- **Primitivas nuevas** en `SceneObjects.jsx` (`geoOf`): `lathe`, `hull`, `tube` y `deform`, además de `box`, `cyl`, `sphere` y `wedge`. Las geometrías se **cachean por clave de parámetros** redondeados a 3 decimales, como ya se hace con los cilindros (`cylCache`), y todas las instancias iguales comparten malla.
- Los parámetros de curva son **números** (ranges) y presets (`select`): no hay listas de puntos en el JSON; así el `sanitize` actual los recorta sin cambios. Un editor de curva con puntos arrastrables sería una segunda fase.
- Compatibilidad: los tipos son aditivos. Un archivo que usa un tipo nuevo, abierto en una versión antigua, pierde esos objetos (`sanitizeObjects` descarta los tipos desconocidos).
- **Eje:** `lathe`, `hull` y `tube` tienen `eje` = `vertical` (por defecto), `adelante` (a lo largo de Y de la escena) o `lateral` (a lo largo de X). Se resuelve con `rot` en las partes, que ya existe, así que el fuselaje de una avioneta o un cohete tumbado no necesitan inclinar el objeto.

### 2.2 Torno (`lathe`) — «Torno» (hecho, F1)

**Implementado** en `objectTypes/curved.js` (`CURVED`, `LATHE_PROFILES`, `latheProfile`), registrado en `objects.js` (categoría *Estructuras*) y dibujado por la pieza primitiva `lathe` de `SceneObjects.jsx` (`latheGeo`: `THREE.LatheGeometry` unitaria con caché por clave de perfil y facetas). Perfiles: cohete, cúpula, jarrón, campana, huso, copa y personalizado; los de aristas (cohete, cúpula) van con tramos rectos y los demás con Catmull-Rom. Las tapas de abajo y de arriba se cierran solas con el radio en 0. Hay un diámetro, un largo, las facetas, el brillo propio y el eje (vertical, tumbado hacia delante o tumbado hacia un lado, con `rot`). Apoyo: solo vertical y si la cabeza mide al menos 0,6 de diámetro (jarrón y copa sí; cohete, cúpula, campana, huso y personalizado, no, porque acaban en punta o estrechos). **Verificado:** node (perfiles y apoyos) y capturas con los siete perfiles, un cohete tumbado y un jarrón con brillo; el panel de la ficha muestra el perfil y el eje como botones. **Límites:** un solo color por torno (un cohete blanco con franja negra son dos tornos); sin pruebas de rendimiento con muchos tornos; los nombres de los perfiles están solo en español.
Un perfil «radio según la altura» que gira alrededor del eje: cohete, cúpula, jarrón, campana, copa, mástil con remate.

| Parámetro | Rango | Por defecto | Notas |
|---|---|---|---|
| `perfil` | cohete · cúpula · jarrón · campana · huso · copa · personalizado | cohete | rellena `r0…r5` |
| `diam` | 0,5–20 | 3 | diámetro máximo |
| `alto` | 0,5–40 | 8 | |
| `r0…r5` | 0–1 | según perfil | radio relativo a las alturas 0, 0,2 … 1; solo editables con `personalizado` (`showIf`) |
| `facetas` | 8–48 | 32 | pocas = aspecto de bajo polígono |
| `brillo` | 0–2 | 0 | brillo propio, como `glow` del bloque |
| `eje` | vertical · adelante · lateral | vertical | §2.1 |

Geometría: `THREE.LatheGeometry` con el perfil interpolado por Catmull-Rom (24 muestras como máximo), en una unidad de tamaño (radio 0,5, altura 1) y escalada por `s` como el resto, así que una sola malla sirve para todos los tamaños. **Un color por parte:** un cohete blanco con tramo negro son dos tornos.
**Apoyo:** un círculo (`shape: 'cyl'`) a la altura `alto` con el radio de la cabeza del perfil; si ese radio es menor de 0,3 (cúpula, ojiva) no ofrece apoyo, como la lámpara.

### 2.3 Casco (`hull`) — «Casco» (hecho, F2)

**Implementado** en `objectTypes/curved.js` (tipo `hull`, categoría *Vehículos*, 12 parámetros) y `hullGeometry.js` (la malla, pura y probada con node), dibujado por la pieza primitiva `hull` de `SceneObjects.jsx` (`hullGeo`, caché por forma y superficie). La malla vive en una caja unitaria y se escala a manga × puntal × largo, así que una sola geometría sirve para todos los tamaños; dos superficies, cada una con su color: **casco** (`color`, con las tapas de proa y popa) y **cubierta o interior** (`color2`). Valores reales: 17 secciones a lo largo, 13 puntos por sección en U, manga máxima en el 45 % del largo, anchura que se afila con `(1 − uᵉ)^(1/e)` donde `e = 4 − 3·finura`, y arrufo de hasta el 30 % del puntal. Con `cubierta` desactivada el casco queda abierto (canoa) con borda de `grosor` ajustable; con `simetrico` es un fuselaje de sección elíptica sin cubierta. La orientación puede ser horizontal (proa hacia delante, el +z local: como un avatar con giro 0, hacia el espectador), de lado o de pie.
**Verificado:** node con nueve variantes (galeón, proa y popa romas, afilado, fondo plano, costados cerrados y abiertos, canoa abierta fina y gruesa, fuselaje): todas **estancas** (sin bordes abiertos), con orientación coherente y volumen positivo (normales hacia fuera); y el apoyo: `makeSupportFn` da 4,25 sobre la cubierta de un casco de puntal 5 y el suelo (0) fuera del rectángulo; capturas del casco por fuera y por arriba, de la canoa abierta con su interior, del fuselaje y del casco de pie. **Límites:** el apoyo es un rectángulo plano a media nave (la borda sube hacia los extremos, y ahí el avatar quedaría algo hundido); abierto, simétrico o de pie no hay apoyo; la forma es facetada (bajo polígono), no un casco liso; un galeón de verdad necesita además los castillos de proa y popa, que se hacen con bloques sobre el casco.
Secciones transversales a lo largo de un eje, interpoladas: casco de barco, fuselaje, canoa, ala gruesa.

| Parámetro | Rango | Por defecto |
|---|---|---|
| `largo` | 4–60 | 24 |
| `manga` (ancho máximo) | 1–20 | 7 |
| `puntal` (alto) | 0,5–12 | 4 |
| `proa` (finura de la proa) | 0–1 | 0,7 |
| `popa` (finura de la popa) | 0–1 | 0,35 |
| `quilla` (0 fondo plano, 1 en V) | 0–1 | 0,6 |
| `arrufo` (la borda sube en proa y popa) | 0–1 | 0,5 |
| `abertura` (los costados se abren hacia arriba) | −0,5–0,5 | 0,15 |
| `cubierta` | sí / no | sí (no = abierto, como una canoa) |
| `grosor` (borda con la cubierta abierta) | 0,1–1 | 0,3 |
| `simetrico` (arriba y abajo iguales: fuselaje, torpedo) | sí / no | no |
| `eje` | vertical · adelante · lateral | adelante |

Geometría: 9 estaciones a lo largo de `largo` con una sección de 7 puntos cada una; el ancho sigue `manga/2 · f(t)` con `f` modelada por `proa` y `popa`; malla indexada con normales calculadas, cacheada por parámetros.
**Apoyo:** un rectángulo `[0,8·largo, 0,8·manga]` a la altura `puntal` si hay cubierta; sin cubierta, ninguno. Colores: `color` (casco) y `color2` (cubierta o interior).

### 2.4 Tubo (`tube`) — «Tubo» (hecho, F3)

**Implementado** en `objectTypes/curved.js` (categoría *Estructuras*) y `shapeGeometry.js` (`tubeMesh`, `tubePath`, puros y probados con node). Valores reales: sección de 12 lados, trayectoria recta (8 tramos), en arco (un tramo cada 6°, de 12 a 96) o en hélice (24 por vuelta, hasta 160), marco arrastrado a lo largo del camino para que no se retuerza, tapa en cada extremo y, en un anillo completo (`arco` ≥ 359,5°), el último círculo es el primero (sin tapas ni costura). La hélice tiene radio `max(2·radio, paso/2)`. `arco` y `plano` se ocultan cuando hay `espiras`. Tumbado (`eje`) se centra y apoya en el suelo. Sin apoyo. **Verificado** con node (recto, arco de 90°, anillo, afinado, hélice de 3 vueltas: mallas estancas y con volumen positivo) y capturas.
Un círculo que recorre una trayectoria: bauprés, tuberías, arcos, anillos, muelles, tentáculos abstractos.

| Parámetro | Rango | Por defecto | Notas |
|---|---|---|---|
| `radio` | 0,05–3 | 0,3 | |
| `largo` | 1–40 | 8 | longitud de la trayectoria |
| `arco` | 0–360° | 0 | 0 recto, 180 un arco, 360 un anillo |
| `plano` | 0–360° | 0 | dirección del plano en el que se curva |
| `espiras` | 0–6 | 0 | vueltas de hélice (muelle); con `espiras` > 0 el `arco` se ignora |
| `afinado` | 0–1 | 1 | radio final relativo al inicial |
| `eje` | §2.1 | vertical | |

Geometría: `THREE.TubeGeometry` sobre una curva generada (segmentos 24 × 12, cacheada). **Sin apoyo** (es un detalle). Escalado uniforme solo: no se estira por ejes.

### 2.5 Deformadores del bloque (`deform`) (hecho, F3)

**Implementado** en el tipo Bloque (`structures.js`: parámetros `afinado`, `curva` y `giro`, visibles para caja, cilindro y cono) y `shapeGeometry.js` (`deformMesh`: caja de 6 caras 6×10, cilindro y cono de 24 lados × 10 anillos, deformados en unidades reales; el doblado desplaza la cara de arriba 0,6·alto·`curva` en x). **Compatibilidad comprobada:** un bloque antiguo (sin los campos) toma los valores neutros 1, 0 y 0 y se dibuja con la primitiva `box` de siempre; `deform` solo se usa si algún valor no es neutro. Apoyo: la cara de arriba × `afinado` (sin apoyo por debajo de 0,15; el doblado y la torsión se ignoran). **Caché:** como cada tamaño es una malla distinta, la caché de formas se vacía al pasar de 300 geometrías para no acumular mallas al arrastrar un deslizador.
Tres parámetros nuevos en el tipo **Bloque** (caja, cilindro y cono; no la esfera ni la cuña): `afinado` (0–1,5; escala de la cara superior respecto de la inferior), `curva` (−1–1; doblado a lo largo de la altura) y `giro` (−180–180°; torsión). Con los tres en su valor neutro el bloque se dibuja exactamente como ahora (misma geometría, mismos archivos). Si no son neutros se usa una malla subdividida 8×8×8 deformada, cacheada.
**Apoyo:** la cara superior es la de arriba con el tamaño × `afinado`; `curva` y `giro` se ignoran (aproximación).

### 2.6 Redondeado (`pill`) — «Forma redondeada» (hecho, F3)

**Implementado** (`curved.js`, `pillMesh`): superelipsoide unitario de 20 × 32 segmentos escalado por `sx, sy, sz`, con `redondez` de 0,2 a 2 y brillo propio; apoyo (rectángulo de 0,6 del tamaño arriba) solo si `redondez` ≤ 0,6. **Verificado** con node (0,3, 1 y 2: estancas y con volumen positivo).
Un superelipsoide: caja de esquinas redondas, cápsula, lenteja, esfera. `sx, sy, sz` (0,2–20) y `redondez` (0,2 casi caja – 1 esfera – 2 diamante). Sirve para cuerpos de avioneta, cabinas, cascos de abstractos. **Apoyo:** el rectángulo de arriba si `redondez` ≤ 0,6; si no, ninguno.

### 2.7 Presentación en la interfaz
- Cada tipo nuevo sale en la categoría que se indica en §2.1 y su ficha usa los controles existentes. Los presets (`perfil`) cambian los valores de `r0…r5` de una vez.
- Límites de coste: se acotan `facetas`, las estaciones del casco y los segmentos del tubo; la malla se cachea por parámetros, así que cien objetos iguales cuestan una geometría.

## 3. Piezas de ejemplo (hechas, F4)

**Hechas (2026-12-11).** Generadores en `tools/piezas/` (`galeon.py`, `cohete.py`, `biplano.py`, `constelacion.py` y `registros_de_piezas.py`, que renombra el templo y escribe los registros de la iglesia y el templo). Cada pieza sale en `Piezas/<nombre>.json` y su montaje, objeto a objeto, en `Registros/<nombre>.json` (el mismo formato que el registro de construcción del editor). Se verificó con node que todos los objetos de las seis piezas pasan `sanitizeObjects` sin perder ninguno, y que reproducir cada registro (`parseLog` + `applyOps`) da todos los objetos; y con capturas de cada una cargada como pieza en el estudio. Cuentas reales: galeón **58** objetos (1 casco, 54 bloques, 2 formas redondeadas, 1 tubo), cohete **35** (1 plataforma, 33 bloques, 1 torno), biplano **36** (1 casco simétrico, 5 formas redondeadas, 30 bloques), constelación **18** (1 plataforma, 4 tornos, 1 bloque retorcido, 6 formas redondeadas, 6 tubos), iglesia 37 y templo 27. El galeón tiene el casco paramétrico, castillos con ventanas encendidas y moldura dorada, tres palos que se afinan, siete velas cuadradas con la cruz roja y una latina, un bauprés que sube porque el tubo se curva, ocho cañones y banderas; el cohete, dos etapas con cofia de torno, franjas, aletas y patas de cuña, plataforma y torre de servicio; el biplano, dos alas con montantes, hélice, dos cabinas, cola y tren; la constelación, una copa dorada con un tallo retorcido, dos anillos cruzados, hélices, esferas encendidas y husos. **Límites:** el galeón no tiene aparejo de cuerdas ni casco liso; las patas del cohete son cuñas rectas (no se pliegan); el biplano no tiene tirantes cruzados; los registros añaden los objetos con pausas por etapa, no los agrupan. Al probarlas apareció un fallo real que ya está corregido: las piezas funden las mallas del mismo color y las geometrías curvas no llevaban el atributo `uv` que sí tienen la caja y el cilindro, así que una pieza con casco o forma redondeada junto a un bloque del mismo color no se dibujaba.

Diseño original (los números eran estimaciones):
Se generan con `tools/piezas/` (como `iglesia.py`) y se guardan en `Piezas/`; cada una lleva un registro en `Registros/` para poder reproducir su montaje. Salvo la iglesia y el templo, **dependen de los tipos curvos** (fases F1–F3). Los números son estimaciones.

| Pieza | Objetos | Cómo se hace | Qué lo hace reconocible |
|---|---|---|---|
| **Iglesia** (hecha, `iglesia.json`) | 37 | 18 bloques, 11 muros, 4 columnas, 2 lámparas, 1 plataforma, 1 escalera | torre con puerta, nave con seis ventanas de vidrio de color y rosetón |
| **Templo griego** (hecho, `Templo_griego_1.json`) | 27 | 16 columnas, 6 bloques, 4 plataformas, 1 escalera | columnata y frontón. `Templo_griego.json` («Mi edificio», 24 objetos) es una versión anterior casi igual: **no se enseña (decisión: solo una versión)**. Hay que **renombrar** los nombres internos («Tenplo», «Mi edificio») antes de mostrarlos |
| **Galeón español** | 60–80 | un `hull` grande (proa 0,8, popa 0,35, arrufo 0,6, madera oscura), castillo de popa y de proa con bloques escalonados y ventanas con brillo propio, tres palos (`lathe` esbelto) con cofas, siete vergas (cilindros horizontales) con velas cuadradas (cajas finas blancas con cruz roja), bauprés (`tube` con arco corto), seis cañones por banda, farol y timón | casco curvo con arrufo, tres palos con velas, popa alta dorada |
| **Cohete tipo Falcon 9** | 25–35 | primera etapa (`lathe` cilíndrico blanco), tramo negro, segunda etapa, cofia (`lathe` ojiva), 9 motores (conos), 4 aletas reticuladas (cajas finas) y 4 patas plegables (cuñas y cajas), plataforma de lanzamiento y torre de servicio (columnas y bloques) | cuerpo blanco con franja negra, patas y aletas |
| **Biplano de dos plazas** | 30–40 | fuselaje (`hull` simétrico o `lathe` con `eje: adelante`), capó y motor (`lathe`), hélice (cajas), **dos alas** (cajas planas con extremos de cilindro) unidas por montantes y tirantes, dos cabinas (cajas oscuras), cola (deriva y estabilizadores), tren con ruedas (cilindros tumbados) | dos alas, montantes y hélice. Más detallada que el tipo «Avioneta» (un ala) |
| **Objeto abstracto** («Constelación») | 20–30 | torno `copa` flotante, tubos helicoidales y anillos, esferas con brillo propio a distintas alturas, conos invertidos, redondeados; paleta de tres colores; todo **fijo** (§1.2) | no representa nada: enseña que se puede hacer arte, no solo cosas |

Límites: el galeón se acerca al tope de 100 objetos por escena si se coloca suelto, pero como **pieza cuenta como 1** (una pieza admite 300, `MAX_PIECE_ITEMS`). El casco del galeón es una aproximación paramétrica, no un modelo exacto.

## 4. Booleanas: qué hay y qué no
- **Hoy no hay ninguna** (`package.json` solo trae three, react y drei). La pared con hueco (`hole: door | window`) no recorta: construye la pared como varias cajas alrededor del hueco, y vale solo para rectángulos en una pared recta.
- **Huecos por tipo:** si un tipo curvo necesita aberturas (portillas del casco, ventanas del fuselaje), se resuelven como **marcas** (discos o cajas finas de otro color o con brillo, pegadas a la superficie), no como huecos reales. Es visual, sin efecto en el apoyo.
- **Si se reabre:** `three-bvh-csg` (dependencia nueva, más peso en el `index.html`), un formato de árbol de operaciones («esta forma menos esta otra») con su `sanitize`, y un apoyo aproximado por caja envolvente. Una pieza grande, se diseñaría aparte.

## 5. «Tus objetos» en la página de inicio (hecho, F5)

**Hecho (2026-12-11):** `home/Home.jsx` (secuenciador en `Backdrop`, rótulo en `Home`), `home/showcase.js` (los 17 objetos base con su encuadre y su parámetro que cambia, y las seis piezas con su cámara y su registro) y los textos en `i18n.js` (`objCats`, `objNames`, `pieceNames`, `topics.objects`, tarjeta nueva `feat2`) en español, inglés y francés. Es la **segunda** tarjeta; las demás se renumeraron. Verificado con Playwright: la secuencia completa de objetos base (con su rótulo de categoría y nombre) y el galeón, la iglesia y el cohete armándose con su contador (p. ej. «58 / 58 · 54 × Bloque · 2 × Forma redondeada · 1 × Casco · 1 × Tubo»); inglés y francés; móvil de 390 px sin desbordes; volver al inicio. **Lo que se hizo distinto del diseño:** son 17 objetos base (no unos 16) y cuatro formas curvas (torno, casco, tubo y forma redondeada); el estudio va sin las lámparas y paneles de su escena (solo lo que se enseña); el nombre de cada objeto lo da la tabla `objNames`, no la etiqueta del catálogo. **No verificado:** las piezas biplano, templo y constelación dentro de la página (sí cargan como pieza y reproducen su registro, comprobado aparte); rendimiento en un equipo modesto.

Diseño original:
Orden de las tarjetas: **Tu avatar · Tus objetos · Tus mundos · Tus historias · Tu taller** (cinco; en pantalla ancha cada una es más estrecha y en el móvil pasan a dos columnas).

**Escenario:** el estudio de «Tu avatar» (`Escena/Estilizados/estudio_fotografico.json`, oculto de la rotación), sin avatares.

**Primera parte, objetos base** (~20 s): los objetos aparecen de uno en uno sobre una plataforma giratoria, agrupados por categoría con un rótulo; algunos cambian de forma mientras giran (altura, anchura, escalones). Selección de unos 16:
Muebles (silla, mesa, sofá) · Estructuras (columna, pared, escalera) · Naturaleza (pino, roca, hoguera) · Aparatos (televisor, lámpara) · Animales (caballo, perro) · Vehículos (coche, barca, avioneta) · Flotantes (isla) · y, cuando existan, **Curvas** (torno, casco, tubo).

**Segunda parte, fabricar algo complejo** (~12 s por pieza): cada pieza de §3 se **arma objeto a objeto** reproduciendo su registro de construcción comprimido (el mismo mecanismo que «Tus mundos»: `applyOps` y la caída de `fallStore`), con la gravedad desconectada (`noGravity`), mientras un contador dice qué lleva: «18 bloques · 11 muros · 4 columnas…». Es la lista de materiales de [creaciones_y_misiones.md](../../transversal/creaciones_y_misiones.md) (C0), calculada con una cuenta por tipo. Al terminar la pieza gira completa. Las seis piezas duran algo más de un minuto.

**Textos** (los tres idiomas, en `i18n.js`): titular, introducción y cuatro puntos, que solo afirman lo que existe (los de curvas, cuando existan). Hace falta traducir los nombres de los ~16 tipos base, los de las curvas y los de las seis piezas. «Tus mundos» pasa a ser la tercera y su texto no debe repetir lo de los objetos.

## 6. Fases y pruebas
| Fase | Qué | Prueba |
|---|---|---|
| F0 ✅ | Interruptor de gravedad, aviso al reactivar, marca «Fijo», cabecera de registro | node: con `objGravity: false` `stepGravity` no se ejecuta; `fixed` no cae; el recuento del aviso coincide con `lands`+`lost`. Playwright: montar en el aire, reactivar y ver caer solo lo no apoyado |
| F1 ✅ | Torno con `eje` y presets | node: la geometría cacheada por parámetros; capturas del cohete, una cúpula y un jarrón en las tres formas de escala; `sanitize` recorta rangos |
| F2 ✅ | Casco | capturas de un galeón y una canoa abierta; apoyo: un avatar camina sobre la cubierta |
| F3 ✅ | Tubo, deformadores y redondeado | `afinado = 1`, `curva = 0` y `giro = 0` dan la geometría de ahora (los archivos antiguos no cambian); capturas |
| F4 ✅ | Las piezas de §3 y sus registros; renombrar los templos | cada pieza carga como pieza, el registro reproduce el mismo resultado; `comprobar` de objetos |
| F5 ✅ | Tarjeta «Tus objetos» y traducciones | Playwright en español, inglés y francés; móvil |
| F6 | Documentación y verificación visual de conjunto | `python tools/docs/comprobar_docs.py --escribir` |

## 7. Límites y riesgos
- **Curvas aproximadas:** el apoyo del avatar sobre un casco o una cúpula es plano. Un barco no tiene «suelo curvo».
- **Sin inclinación del objeto entero:** el casco del galeón va recto y el bauprés se hace con `tube`. Un barco escorado exigiría `pitch`/`roll` visuales (§1.3).
- **Coste de dibujo:** las mallas se cachean, pero un galeón son 60–80 partes; hay que medirlo en un equipo modesto antes de ponerlo en la página de inicio.
- **Archivos nuevos en versiones viejas:** pierden los objetos de tipo desconocido (§2.1).
- **Planos que usan curvas:** un registro con tipos nuevos no se puede reproducir sin la versión que los tiene.

## 8. Decisiones de la revisión (2026-12-11)
1. **Galeón:** primero con el casco paramétrico; después se decide si hace falta más fidelidad.
2. **Categorías:** se usan las existentes; se prueba y se decide.
3. **Marca «Fijo»:** sí (ejemplo: un escenario con un avión volando). Hecha en F0.
4. **Templo:** solo una versión (`Templo_griego_1.json`, renombrada).
