# Spec — Objetos del escenario

> **Pestaña `objects`** (grupo Mundo, barra derecha) · panel `panels/ObjectsTab.jsx` + `BuildLogSection.jsx` · código en `objects.js`, `objectTypes/`, `SceneObjects.jsx`, `supports.js`, `useGroundDrag.js`, `buildLog.js`, `state/useBuildLog.js`.

> **Estado (2026-12-06): hecho.** O0–O5 y E4 (apoyo del avatar), luz y fuego, agua animada y vehículos (43 tipos en seis categorías: Muebles, Estructuras, Naturaleza, Aparatos, Animales y Vehículos), selección con clic y movimiento con G y Z, piezas, registro de construcción (deshacer, rehacer, grabar) y registros de las escenas; ver las notas «hecho» al final. Las secciones 1–9 son el diseño original (el catálogo de §4 se quedó corto: hay más tipos). Desarrolla la fase **E3** (y prepara la **E4**) de [entorno.md](entorno.md); sustituye su §3.4. Los objetos son **estáticos** y de **cinco categorías**: Muebles, Animales, Aparatos, Naturaleza y Estructuras. «Vehículos» se añadió después. Los varios avatares (E7) se tratan después de cerrar el escenario.

**Criterio de aceptación general:** el usuario coloca en la escena un banco, un pino y un perro, los mueve, gira, escala y recolorea, guarda la escena en un `.json`, la carga en otra sesión y obtiene lo mismo, con sombras sobre el piso.

---

## Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Añadir** | Las seis categorías (muebles, estructuras, naturaleza, aparatos, animales, vehículos) y `+ tipo` para cada objeto |
| **En la escena** | La lista de objetos (marcar, seleccionar), `Ocultar`, `Duplicar`, `Borrar` y `Quitar todos` |
| **Registro de construcción** | Grabar, reproducir (1×, 2×, 4×), guardar y cargar la construcción; deshacer y rehacer con Ctrl+Z / Ctrl+Y |
| **Piezas** | Agrupar los marcados, desagrupar, guardar y cargar una pieza (y «☁ Biblioteca») |
| **Ficha** | Solo con un objeto seleccionado: X, Y, giro, altura y los parámetros de su tipo |

## 1. Idea central: el objeto es una receta, no una malla

Igual que una nariz o una prenda, **cada tipo de objeto es una entrada de un catálogo** con una tabla de parámetros, y la geometría se construye con **primitivas** al vuelo. Sin modelos importados ni texturas de archivo: es reproducible, funciona offline y se guarda como JSON.

Un tipo del catálogo (`src/objects/…`, por categoría) tiene:

| Campo | Descripción |
|---|---|
| `cat` | `furniture`, `animals`, `devices`, `nature`, `structures`. |
| `label` | Nombre que ve el usuario. |
| `params` | Parámetros propios, con la misma forma que `BG_TYPES` y `FLOOR_TYPES` (`range`, `color`, `select`, `bool`, `showIf`). El panel se genera de la tabla. |
| `build(p)` | Devuelve la lista de **piezas** (primitiva, posición, tamaño, giro, papel de color) en coordenadas locales. |
| `support(p)` | Devuelve las **superficies de apoyo** (ver §5). Puede ser vacía. |

Papeles de color: cada tipo declara sus colores (`color`, `color2`, `color3`) y cada pieza usa uno. Así una silla tiene «madera» y «tapizado»; un perro, «pelaje» y «hocico».

### Primitivas

`box`, `cylinder` (radio superior e inferior distintos: sirve de cono), `sphere` (con escala por eje: elipsoide), `capsule`, `wedge` (cuña) y `lathe` (perfil de revolución, para jarrones, troncos, lámparas). Todas ya existen en el proyecto o son una línea de three.js; el cuerpo y la ropa usan las mismas técnicas.

Los animales y las plantas son **estilizados** (elipsoides, cilindros y conos, como el cuerpo del avatar), no realistas. Es una decisión de estilo: encaja con el avatar y no exige modelado.

## 2. Instancia en la escena (`objects[]`)

Sustituye la tabla de entorno.md §3.4. La escena guarda **instancias**, no geometría:

```jsonc
{
  "id": "o3",
  "type": "bench",          // id del catálogo
  "pos": [4, -2],           // X, Y en el suelo (coordenadas del escenario)
  "lift": 0,                // altura extra sobre el suelo (Z); 0 = apoyado
  "yaw": 90,                // giro sobre la vertical, en grados
  "scale": 1,               // tamaño global
  "color": "#8a6a3f",       // papeles de color del tipo
  "color2": "#3b2f25",
  "params": { "length": 1.4 }
}
```

- **Posición:** `pos` es el punto del suelo bajo el centro del objeto; la **base** del objeto está en Z = 0 + `lift`. No hay altura absoluta que el usuario deba calcular.
- **Tamaño:** un `scale` global (0.3–3) más los parámetros propios del tipo (largo del banco, altura del árbol…). El escalado no uniforme se logra con parámetros, no con un vector libre; así las proporciones siguen siendo coherentes.
- **Apilar** (un jarrón sobre una mesa): se usa `lift` con la altura de la superficie; la unión automática («poner sobre») queda para después (§9).
- **Límites de validación:** como máximo 100 objetos; `pos` dentro de ±60 (1,5 × el piso más grande, 40; la validación no conoce el piso de la escena); `lift` de 0 a 30; `scale` de 0,3 a 3; cada parámetro acotado por su tabla.
- **Forma real en el código:** la instancia lleva `x` e `y` sueltos (no `pos: [x, y]`) y `visible`; `color` y `color2` son los papeles de color del tipo. Los identificadores son `o1`, `o2`…

## 3. Referencias de tamaño

El avatar por defecto mide unos 6.4 (coordenadas.md §2): rodilla ≈ 1.4, cadera ≈ 2.9, centro de la cabeza ≈ 5.4. Los tipos se dimensionan contra esa escala. *Todas son estimaciones a ajustar al verlas junto al avatar.*

| Objeto | Medida de partida |
|---|---|
| Silla | asiento a 1.4; respaldo hasta 3.4; ancho 1.7 |
| Mesa | tablero a 2.9; 5 × 3 |
| Puerta | 7.5 de alto × 3.5 de ancho |
| Escalón | alto 0.7 |
| Perro / gato | 1.5 / 1.1 de alto a la cruz |
| Caballo | 5.0 de alto a la cruz |
| Pino / árbol | 14 / 12 de alto |

## 4. Primer catálogo propuesto

> **Catálogo real (2026-12-06): 43 tipos** en seis categorías (animals 6, devices 6, furniture 6, nature 8, structures 8, vehicles 9). Las tablas de abajo son la **propuesta original**; los tipos y parámetros que valen son los del código (`src/objectTypes/*.js`, exportados a `tools/escenarios/catalogos.json` por `exportar_catalogos.mjs`) y los de las notas «hecho» del final de esta spec.


Seis tipos por categoría. Cada uno con sus parámetros principales.

### Muebles
| Tipo | Parámetros principales |
|---|---|
| Silla | altura del asiento, alto del respaldo, ancho, patas (4 / pedestal) |
| Mesa | largo, ancho, alto, patas (4 / pedestal / bloque), grosor del tablero |
| Banco | largo, alto, con o sin respaldo |
| Sofá | plazas (1–3), alto del respaldo, brazos sí/no |
| Cama | ancho, largo, cabecero sí/no |
| Estantería | alto, ancho, número de baldas |

### Naturaleza
| Tipo | Parámetros principales |
|---|---|
| Pino | alto, número de capas, color del follaje |
| Árbol de copa redonda | alto, grosor del tronco, tamaño de la copa |
| Arbusto | ancho, alto, densidad (número de masas) |
| Roca | tamaño, aplastamiento, irregularidad (semilla) |
| Tronco | largo, grosor, tumbado / de pie |
| Flor | alto, color de los pétalos, número de pétalos |

### Estructuras
| Tipo | Parámetros principales |
|---|---|
| Bloque | primitiva (`box`, `cylinder`, `cone`, `wedge`, `sphere`) y tamaño por eje; conserva la composición libre del plan original |
| Pared | largo, alto, grosor, **hueco** (ninguno / puerta / ventana) con su posición |
| Columna | alto, radio, base y capitel sí/no, fuste cuadrado / redondo |
| Tarima / escalón | largo, ancho, alto, `solid` |
| Escalera | número de peldaños, alto total, ancho |
| Valla | largo, alto, separación de los postes |

### Aparatos
| Tipo | Parámetros principales |
|---|---|
| Televisor | diagonal, soporte (pie / pared) |
| Ordenador | monitor + teclado; portátil / sobremesa |
| Lámpara de pie | alto, forma de la pantalla (lathe), color |
| Radio | ancho, antena sí/no |
| Makiwara | alto, grosor (útil para el karate del proyecto) |
| Saco de boxeo | alto, radio, colgado de una cadena |

*«Aparatos» se interpreta como electrónica, electrodomésticos y equipo de entrenamiento. Si pensabas en otra cosa, solo cambia esta lista.*

### Animales (estáticos)
| Tipo | Parámetros principales |
|---|---|
| Perro | tamaño, largo del hocico, orejas (caídas / erguidas), cola |
| Gato | tamaño, sentado / de pie |
| Pájaro | tamaño, pico, cola |
| Conejo | tamaño, largo de las orejas |
| Caballo | tamaño, crin sí/no |
| Tortuga | tamaño, alto del caparazón |

Todos van en una **pose fija** (de pie o sentado, elegible donde tenga sentido). Sin esqueleto ni animación: cuando se quieran animar habrá que dar a cada animal articulaciones, como el cuerpo del avatar.

### Vehículos (reservada)
No se implementa ahora: la forma de coche, bicicleta o barco con primitivas es costosa y poco convincente. La categoría existe en el catálogo como vacía para no cambiar el formato después.

## 5. Superficies de apoyo (preparación de E4)

Aunque en E3 nadie las use, cada tipo declara **desde el principio** dónde puede apoyarse el avatar, para no rehacer el catálogo después.

`support(p)` devuelve una lista de superficies **horizontales** en coordenadas locales:

| Campo | Descripción |
|---|---|
| `shape` | `box` o `cyl` (en planta). |
| `center`, `size` | Rectángulo `[cx, cy]` + `[sx, sy]`, o círculo `[cx, cy]` + `r`. |
| `top` | Altura de la superficie, en coordenadas locales. |
| `use` | `stand` (de pie: escalón, tarima), `sit` (sentarse: asiento, banco, sofá, borde de la cama) o `lean` (reservado). |

La función de E4, `supportHeight(x, y)`, transforma estas superficies a coordenadas del escenario (posición, giro, escala, `lift`) y devuelve la mayor altura bajo el punto. Es la que sustituye al escalar `groundY` de `Body2.jsx` (entorno.md §4).

Ejemplos: silla → un `sit` en el asiento; tarima → un `stand`; árbol, perro y flor → ninguna superficie; mesa → un `stand` en el tablero (no pensado para sentarse).

**Límites heredados de E4:** solo cuenta la cara superior; no hay colisión lateral (el avatar atraviesa un respaldo o una pared). Los objetos sin superficie de apoyo no afectan al avatar.

## 6. Dibujo, sombras y rendimiento

- Cada instancia es un `THREE.Group` de mallas. Los materiales se **comparten por color y rugosidad** en una caché, para no crear uno por pieza.
- Todas las piezas **proyectan y reciben sombra** de la luz principal (E1). La cámara de sombra ya se ajusta al tamaño del piso; los objetos que queden fuera del piso no proyectan.
- Las geometrías son **unitarias y compartidas** (caja, esfera, cuña, cilindros por razón de radio) y cada pieza solo lleva posición y escala: mover, girar o cambiar un parámetro **no reconstruye geometrías**. (Sustituye a la idea inicial de cachearlas por parámetros.)
- **Presupuesto:** unos 100 objetos y decenas de miles de triángulos en total; se medirá con una escena de 30 objetos en E3 (el mapa de sombras es de 4096², heredado de E1).
- Las piezas no usan texturas en esta fase (colores lisos con rugosidad). Si se añade veta de madera o similar, irá como textura procedural, igual que el piso.

## 7. Interfaz

**Objetos es una pestaña de la barra izquierda, al mismo nivel que Rostro, Cuerpo, Ropa y Escena** (`LEFT_TABS` en `App.jsx`: `['objects', 'Objetos']`, con su panel `panels/ObjectsTab.jsx`). No va dentro de Escena: la lista de objetos y el catálogo crecerán, y la ropa ya se separó por la misma razón.

Qué queda en cada pestaña:
- **Escena:** piso, luz, fondo y el archivo de escena.
- **Objetos:** añadir, lista y ficha de objetos (abajo).
- **Guardado:** el archivo de escena sigue en Escena y guarda también los objetos, porque son parte de la escena. La pestaña Objetos no tiene archivo propio en la primera versión; más adelante podría exportarse un «conjunto» de objetos (un comedor) para reutilizarlo, como el archivo de ropa.

Secciones de la pestaña (acordeón, como las demás):

1. **Añadir:** pestañas por categoría (como las de la nariz) con los tipos como botones; al pulsar uno se crea en el centro del escenario, delante del avatar.
2. **Lista** de objetos de la escena: seleccionar, duplicar, borrar, mostrar u ocultar.
3. **Ficha del seleccionado:** `X`, `Y`, giro, escala, altura sobre el suelo («Apoyar en el suelo» pone `lift` en 0), colores y los parámetros propios del tipo, generados desde la tabla.
4. **Plantillas de escena** (más adelante): conjuntos listos, como «Comedor» (mesa + cuatro sillas) o «Jardín».

La **selección con clic en el lienzo** y arrastrar en el suelo son deseables, pero no entran en la primera versión: se empieza con deslizadores y lista. El arrastre convivirá con la órbita de la cámara, y eso hay que diseñarlo con cuidado (ver §9).

## 8. Archivo

- Las instancias van en la escena: `objects: [...]` dentro de `{ v: 1, type: 'scene', … }` (`state/sceneFile.js`). No hace falta subir la versión del archivo: es un campo nuevo opcional, y las escenas anteriores se cargan con `objects: []`.
- `sanitizeObjects()` valida al cargar, como `sanitizeLight` y `sanitizeFloor`: tipo desconocido, número fuera de rango o color mal formado se **descarta o se corrige**, nunca rompe la escena. Los parámetros de cada objeto se validan contra la tabla de su tipo.
- La escena crece: un archivo con 100 objetos es JSON pequeño (unos 150 bytes por instancia).

## 9. Fases

| Fase | Contenido | Criterio de aceptación | Estado |
|---|---|---|---|
| **O0** | Formato del catálogo, caché de materiales y geometrías, `sanitizeObjects`, pestaña «Objetos» con añadir, lista y ficha; tipos de prueba: **Bloque** y **Banco**; guardar en la escena. | Un banco y un bloque se colocan, se giran y se guardan; sombra sobre el piso. | Hecho |
| **O1** | **Estructuras** y **Muebles** completos. | Una mesa con cuatro sillas se compone y se guarda. | Hecho |
| **O2** | **Naturaleza**. | Un bosquecillo de pinos, rocas y arbustos sobre el terreno. | Hecho |
| **O3** | **Aparatos**. | Un makiwara y un saco al lado del avatar. | Hecho |
| **O4** | **Animales**. | Un perro sentado junto al avatar, reconocible de perfil. | Hecho |
| **O5** | Selección con clic y arrastre en el suelo. | Seleccionar un objeto y moverlo sin que la cámara se mueva. | Hecho (también selección de avatares, A4) |
| **E4** | `supportHeight` en `Body2.jsx` con las superficies de §5. | El avatar se sienta en un banco y sus nalgas y pies no atraviesan el objeto. | Hecho (`supports.js`) |

Orden recomendado: O0 primero (todo cuelga de ahí), después **Estructuras y Muebles** (los que más necesita el avatar, y los más sencillos: son cajas y cilindros), luego Naturaleza. Los **animales** al final, por ser la categoría que más depende del ojo.

## 10. Decisiones y preguntas abiertas

**Decisiones**
- Objeto = **receta paramétrica** de un catálogo (como las narices y la ropa), no una malla importada.
- La escena guarda instancias con `type`, posición, giro, escala, color y parámetros.
- Las superficies de apoyo se declaran **desde el primer tipo**, aunque E4 llegue después.
- Estilo **estilizado** para animales y plantas, coherente con el avatar.
- «Vehículos» se reserva sin implementar.
- Sin física, sin colisión lateral y sin animación en esta fase.

**Abiertas**
- ¿Un objeto puede estar sobre otro de forma automática («poner sobre»)? Hoy se hace a mano con `lift`.
- ¿Las lámparas emiten luz? Se propone que no en la primera versión (solo el modelo de la lámpara); una luz puntual por objeto encarece las sombras y exige más del render.
- Cómo conviven el arrastre de un objeto y la órbita de la cámara (O5).
- Escalado de los animales: ¿cada tipo con su `scale` propio o todos relativos al avatar? Se propone relativo al avatar.
- ¿Plantillas de escena en el catálogo (Comedor, Jardín, Dojo)? Se decidirá cuando haya objetos suficientes.

> **O0 hecho (2026-12-05):** `src/objects.js` (catálogo con `OBJECT_CATS`, `OBJECT_TYPES`, `createObject`, `cloneObject`, `sanitizeObjects`), `src/SceneObjects.jsx` (dibujo con geometrías unitarias y materiales compartidos por color) y `src/panels/ObjectsTab.jsx` (pestaña «Objetos»: añadir por categoría, lista, ficha). Tipos: **Bloque** (`block`, en Estructuras: caja, cilindro, cono, esfera, cuña) y **Banco** (`bench`, en Muebles). Los objetos van en el archivo de escena (`objects`). Detalles que difieren de la propuesta: los títulos de sección de la pestaña son fijos («Añadir», «En la escena», «Ficha») porque el acordeón identifica la sección abierta por su título; la selección es solo por lista (sin clic en el lienzo, O5) y tiñe el objeto de azul mientras la pestaña Objetos está abierta. Verificado con Playwright: añadir, duplicar, ocultar, borrar, guardar, cargar, reinicio con «Base» y un archivo hostil (tipo desconocido, números fuera de rango, colores mal formados, 156 objetos → 97 válidos).

> **O1 hecho (2026-12-05):** el catálogo se parte en `src/objectTypes/furniture.js` y `structures.js` (con ayudas en `shared.js`); `objects.js` los une en `OBJECT_TYPES`. **Muebles:** silla (patas de cuatro o pedestal), mesa (cuatro, pedestal o bloque), banco, sofá (1–3 plazas, brazos opcionales), cama (cabecero opcional, almohada) y estantería (2–8 baldas). **Estructuras:** bloque, pared (hueco ninguno, puerta o ventana, con posición, alto y alféizar), columna (fuste redondo o cuadrado, base y capitel), tarima, escalera (peldaños, alto y fondo; sube hacia −z) y valla (postes y travesaños). Todos declaran sus superficies de apoyo (`stand` o `sit`; la escalera, una por peldaño) y ninguno las usa aún. Verificado con una captura de cada tipo junto al avatar. Límites: la pared con hueco no tiene marco ni hoja de puerta; la cama no tiene patas; las piezas son cajas y cilindros sin biseles.

> **E4 hecho (2026-12-05):** `src/supports.js` (`worldSurfaces`, `makeSupportFn`) lleva las superficies de §5 al mundo (posición, giro, escala y `lift` de cada objeto; solo objetos visibles) y `Stage.jsx` pasa la función a `Face` → `Body2` (prop `supportFn`; `null` si no hay objetos). En `Body2.jsx` el anclaje calcula, para cada punto de contacto, `soporte(x, z) − (y − r)` y aplica el mayor; con `supportFn = null` el soporte es `groundY` y el resultado es el de antes. Verificado: de pie sobre una tarima de 2 de alto (pies sobre la cara superior), sentado en un banco (pelvis y muslos en el asiento, piernas colgando), y al apartar el objeto el avatar vuelve al suelo. Límites: el salto de altura es instantáneo, solo cuenta la cara superior y las superficies `lean` no se usan.

> **O2 hecho (2026-12-05):** `src/objectTypes/nature.js`. **Pino** (alto, ancho de la copa, capas de conos), **árbol** (alto, radio de la copa, grosor del tronco, masas de la copa), **arbusto** (ancho, alto, masas), **roca** (tamaño, aplastamiento, irregularidad y semilla), **tronco** (largo, radio; tumbado o de pie: de pie es un tocón con superficie de apoyo `sit` si mide hasta 1,8 y `stand` si más) y **flor** (alto, tamaño, pétalos; tres colores). Para la flor se añadió un **tercer papel de color** (`color3`) a las instancias (`createObject`, `sanitizeObjects`) y a las piezas (`r: 'color3'`). Difiere de §4 en que el árbol no tiene variante de palmera y la flor no tiene hojas. Verificado con capturas de los seis tipos junto al avatar y de la flor, la roca, el arbusto y el tocón de cerca. Límites: son formas muy estilizadas (elipsoides y conos), sin textura ni variación de color por pieza; solo el tocón sirve de apoyo; no hay viento ni animación.

> **O3 hecho (2026-12-05):** `src/objectTypes/devices.js`. **Televisor** (ancho, con pie o de pared, encendida o apagada), **ordenador** (sobremesa o portátil, ancho, encendido), **lámpara** (alto, ancho y alto de la pantalla troncocónica), **radio** (ancho, antena), **makiwara** (alto, grosor: poste con almohadilla de cuerda sobre una base) y **saco de boxeo** (colgado de un pórtico o sobre una base; alto del soporte, del saco y radio). La pantalla encendida usa el tercer color (`color3`). Difiere de §4 en que el televisor no tiene «diagonal» sino ancho de pantalla (proporción 16:9 fija) y el saco ofrece pórtico o base en lugar de colgar de «una cadena» sola, que flotaría. Verificado con capturas: los aparatos de pie junto al avatar y un televisor, dos ordenadores y una radio sobre una mesa (con `lift` 2,9). Límites: ninguno emite luz ni se mueve; el saco no se balancea; los objetos pequeños se colocan sobre una mesa con la altura a mano (`lift`), sin «poner sobre» automático; ninguno es superficie de apoyo.

> **O4 hecho (2026-12-05):** `src/objectTypes/animals.js`. **Perro** (de pie o sentado; hocico, orejas caídas o erguidas, cola), **gato** (sentado o de pie; largo de la cola), **pájaro** (pico y cola), **conejo** (largo de las orejas), **caballo** (con o sin crin) y **tortuga** (alto del caparazón). Todos tienen un parámetro `size` que multiplica sus piezas (`scaled` en `shared.js`) y un valor por defecto proporcionado al avatar: el perro mide 1,4 veces su medida base, el caballo llega con la cabeza a la del avatar. Miran hacia +z (de frente a la cámara con giro 0), tienen ojos y nariz como piezas pequeñas y no son superficie de apoyo. Difieren de §4 en que el perro y el gato son los únicos con pose elegible (sentado o de pie) y en que el caballo es de pie y fijo. Verificado con capturas: los seis animales y las dos poses de perro y gato, y el caballo y el perro de perfil junto al avatar. Límites: muy estilizados (se reconocen por la silueta, no por el detalle); sin esqueleto ni animación; la cola del caballo es un cilindro rígido; el avatar no puede montar al caballo (no hay superficie de apoyo en el lomo).

> **Luz y fuego hechos (2026-12-05):** los objetos pueden **emitir luz**. Una pieza con `g` (brillo propio) se dibuja con material autoiluminado (pantalla de la lámpara, pantalla del televisor, ventanas del bloque con `glow`); una con `u` es una llama o brillo sin sombreado; una con `fl` es una **llama animada** (cono que respira y se mece con el reloj de la escena, así que es reproducible al grabar vídeo) y `smoke` es un humo de bolas que suben. Además un tipo puede declarar `emit(p)` → `[{ c, color, i, d, fl }]` (posición local, color o papel de color, potencia en candelas, distancia, parpadeo): `SceneObjects.jsx` reúne los emisores de los objetos visibles y mantiene **8 luces puntuales fijas** (el número no cambia, así el sombreado no se recompila) asignadas a los más importantes (potencia ÷ distancia al centro); sin sombras. En la pestaña Entorno → Luz hay `emitOn` (activa) y `emitInt` (fuerza). Tipos nuevos: **Hoguera** (`campfire`, Naturaleza: piedras, leños, dos llamas y humo opcional), **Antorcha** (`torch`) y **Brasero** (`brazier`) en Estructuras; la **lámpara** gana `on` y `power`; el **televisor** y el **bloque** (`glow`) brillan. Límites: máximo 8 luces a la vez (las demás solo se ven encendidas, sin iluminar); las luces no proyectan sombra; el humo y las llamas son formas simples.

> **Agua hecha (2026-12-05):** tipo **Agua** (`water`, Naturaleza; `water()` en `shared.js`, componente `Water` en `SceneObjects.jsx`). Es un plano rectangular subdividido (80×80) con un `MeshStandardMaterial` transparente al que se inyectan las olas en el sombreador (`onBeforeCompile`): suma de tres senos que desplaza la altura y inclina la normal, así la luz brilla en las crestas; el tiempo es el del reloj de la escena (reproducible al grabar). Parámetros: ancho, fondo, altura y frecuencia de las olas, velocidad, dirección de la corriente, espuma en la orilla (cuatro franjas claras con `color2`) y transparencia. Escenas nuevas: `rio_puente`, `ribera_lago` (con embarcadero y barca) y `costa_playa`. Límites: solo rectangular; sin reflejos del entorno ni refracción; sin profundidad (se ve el suelo a través); sin orilla que siga la ola; el avatar no nada ni salpica; el agua debe quedar fuera del centro libre porque no se comprueba su oleaje como suelo.

> **Vehículos hechos (2026-12-05):** categoría nueva **Vehículos** (`src/objectTypes/vehicles.js`, 9 tipos). **Coche** (berlina, compacto, pickup o deportivo; largo; faros encendidos), **Furgoneta**, **Autobús**, **Camión** (con caja volquete inclinada opcional), **Bicicleta**, **Moto**, **Barca** (de remos, de vela o lancha; la quilla queda 0,3 bajo el suelo, así que sobre agua se pone con `lift` ≈ 0,2), **Avioneta** y **Tren** (locomotora, 0–4 vagones y vía opcional). Medidas con 1 m ≈ 3,65 (el avatar mide 6,4): un coche de 15 de largo es unos 4 m. Miran a +z; las ruedas son cilindros con el eje en X y un buje claro; cristales y faros llevan colores fijos y los faros/luces traseras brillan (`g`) pero no iluminan. Los techos de coche (salvo pickup), furgoneta y autobús son superficie de apoyo (`stand`). Colores: `color` carrocería, `color2` detalle (franja, vela, carga), `color3` neumáticos y piezas oscuras. Límites: estáticos (las ruedas no giran ni hay motor); sin interior ni asientos para sentarse; las ruedas de la bicicleta y la moto son discos; no hay colisión.

## Selección y arrastre con el ratón (O5, A4)
- Código: `src/useGroundDrag.js` (`useMoveKey`, `useGroundDrag`), usado por `SceneObjects.jsx` (objetos) y `Stage.jsx` (`FaceDraggable`, avatares; `Face` recibe la prop `pointer`). `App.jsx` conecta `pickObject`/`moveObject` y `selectAvatar`/`patchAvatar`.
- Un **clic** elige el objeto (y abre la pestaña «Objetos») o el avatar (el que editan los paneles). Un clic en el vacío deselecciona el objeto.
- Para **mover** hay que mantener pulsada la tecla **G** y arrastrar: así un arrastre normal solo gira la cámara y no se mueve nada por accidente. Se mueve por un plano horizontal a la altura del punto agarrado (la cámara se bloquea mientras), con paso de 0,05 y límite ±60. Una nota en la esquina del lienzo lo recuerda. La tecla se ignora al escribir en un campo y se suelta al perder el foco.
- Para **subir o bajar** un objeto (su `lift`, de 0 a 30, paso 0,05) se mantiene pulsada la tecla **Z** y se arrastra arriba o abajo, sobre un plano vertical que mira a la cámara. Solo vale para objetos y piezas: la altura de los avatares la calcula el anclaje y con Z no se mueven (se discutirá aparte).
- Llamas y humo no reciben clics (`raycast` nulo). El agua sí.
- Límites: solo mueve en X/Y (la elevación y el giro se editan en la ficha); no hay deshacer; el avatar llega con retraso a la posición porque `Face` suaviza el movimiento.

## Piezas: grupos guardables
- Una **pieza** es un objeto de la escena con `type: 'piece'` y `piece: { name, items: [objetos con coordenadas relativas a ella] }`. Cuenta como **1** en el tope de 100 (hasta 300 objetos dentro) y se mueve, gira y escala entera. No se anidan: al agrupar una pieza con otros objetos se aplana.
- Código: `makePiece`, `ungroupPiece`, `expandObjects`, `sanitizeObjects` en `src/objects.js`; dibujo en `ScenePiece` (`SceneObjects.jsx`); interfaz en la sección «Piezas» de `panels/ObjectsTab.jsx`. `expandObjects` pasa cada pieza a objetos en coordenadas del escenario y lo usan el apoyo del avatar (`supports.js`) y las luces (`collectEmitters`), así que el avatar se apoya en una pieza y sus lámparas o fuegos iluminan.
- Uso: **Mayús+clic** (en el lienzo o en la lista «En la escena») marca varios objetos → «Agrupar marcados». «Desagrupar» devuelve los objetos sueltos (así se edita el contenido). «Guardar pieza…» baja un `.json` (`{ v: 2, type: 'piece', name, items }`) y «Cargar pieza…» la mete en cualquier escena. Las piezas también viajan dentro del archivo de escena.
- Rendimiento: los objetos estáticos de una pieza se **funden en una malla por color** (`mergeGeometries`); los que tienen fuego, agua, humo o brillo propio (lámparas, antorchas) se dibujan sueltos para conservar su animación.
- Límites: la ficha de una pieza no tiene colores ni parámetros (no se pueden recolorear sus objetos; hay que desagrupar); no hay editar dentro; el archivo de escena repite el contenido si hay la misma pieza varias veces; no se ha medido el rendimiento con muchas piezas grandes.

### Biblioteca de piezas (`Piezas/`)
- `Piezas/<nombre>.json` son piezas hechas, para «Cargar pieza…». Hoy: `iglesia.json` (37 objetos: torre con puerta, campanario y aguja con cruz, nave con seis vidrieras, rosetón, tejado a dos aguas, plataforma, escalera y dos farolas). Los muros usan el tipo `wall` con hueco real de puerta y de ventana.
- Se generan con `tools/piezas/<nombre>.py` (`python tools/piezas/iglesia.py`): construye con los objetos de `lib.py`, los agrupa igual que `makePiece` (`a_pieza`) y escribe la pieza sola y la escena de pruebas `Escena/construccion.json` con la pieza ya puesta (conserva su piso, luz y fondo).

## Registro de construcción: deshacer, rehacer y grabar (hecho)

Código: `src/buildLog.js` (puro, sin React), `src/state/useBuildLog.js` (hook), `src/panels/BuildLogSection.jsx` (bloque «Registro de construcción» de la pestaña Objetos). Solo cubre la **lista de objetos**; avatares, luz, piso y cámara no entran todavía.

- **Un único punto de entrada.** La lista de objetos vive en `useBuildLog()` y todo cambio pasa por su `setObjects` (misma firma que el de `useState`). De cada cambio se calcula por **diferencia** (antes → después) una lista de operaciones, así que sirve para cualquier botón, deslizador o arrastre sin tocarlos uno a uno:
  `{ op: 'add', obj }` · `{ op: 'del', id }` · `{ op: 'set', id, patch }` (`patch` = solo los campos que cambian: x, y, lift, yaw, scale, visible, color, color2, color3, params, piece).
- **Deshacer y rehacer:** botones y **Ctrl+Z / Ctrl+Y** (o Ctrl+Mayús+Z) en la pestaña Objetos; no actúan al escribir en un campo de texto, pero sí con un deslizador enfocado. Hasta 200 pasos. Los cambios seguidos del mismo tipo sobre el mismo objeto (un arrastre, un deslizador) se funden en un paso si van a menos de 0,8 s uno de otro. Cada paso guarda la lista de antes y la de después (listas inmutables que comparten objetos, así que cuesta poca memoria). Un cambio nuevo borra lo rehacible. Cargar una escena o «↺ Base» vacía la historia.
- **Grabar:** «● Grabar» parte de la lista que haya en ese momento y apunta cada paso con su tiempo (también los deshacer y rehacer). Hasta 20 000 pasos. Mientras se graba o se reproduce aparece un aviso rojo sobre el lienzo (pulsarlo para parar). «■ Parar» deja el registro listo: se puede reproducir, guardar o descartar.
- **Reproducir:** vuelve a la lista inicial del registro y rehace los pasos con sus tiempos reales, acortando las pausas largas a 1,5 s; velocidades 1×, 2× y 4×. El final queda como un paso de deshacer («Reproducir construcción»): Ctrl+Z devuelve la escena que había antes. Mientras se reproduce no se puede editar.
- **Archivo** `.json`: `{ v: 1, type: 'build-log', name, start: [objetos], entries: [{ ms, label, ops }], durationMs }`. Al cargarlo, la lista inicial pasa por `sanitizeObjects` y cada operación por la misma validación al aplicarla: un registro con valores fuera de rango o tipos desconocidos se corrige o se descarta y no rompe la escena. Es el candidato natural a contrato para que una IA construya escenas (las operaciones serían eventos del guion).
- **Límites:** solo objetos; el registro no va dentro del archivo de escena (se guarda aparte); la grabación no incluye la cámara ni el avatar, así que el «timelapse» enseña la obra, no el movimiento de cámara; la historia se pierde al cerrar la aplicación; un arrastre grabado son muchos pasos pequeños (pesa); las operaciones de piezas guardan la pieza entera cada vez que cambia su contenido; no hay saltar a un paso concreto de la historia (solo deshacer/rehacer de uno en uno); el nombre del paso es solo informativo.

### Registros de construcción de las escenas y piezas (`Registros/`)
La carpeta `Registros/` trae un registro de construcción por cada escena (con 3 objetos o más) y cada pieza guardada: 52 escenas y 3 piezas (`pieza_iglesia`, `pieza_templo_griego`, `pieza_templo_griego_1`). Cada uno pone los objetos uno a uno en el orden en que se crearon, y se llama como la escena (`Registros/<escena>.json`; las piezas, `pieza_<nombre>.json`).
- **Cómo se ven:** cargar la escena (Archivo → Escena → «↑ Cargar»), abrir Objetos → «Registro de construcción» → «↑ Cargar registro…» y «▶ Reproducir». Los objetos de la escena desaparecen y se levantan paso a paso (el piso, el cielo y la luz se quedan); Ctrl+Z regresa. El registro parte de una lista vacía, así que solo sirve con su escena. El de una pieza se carga sobre una escena cualquiera: la pieza se levanta a 16 del centro.
- **Escenas del generador** (`tools/escenarios/escenas/*.py`): `python tools/escenarios/construir.py --registros` escribe solo los registros (no toca las escenas) y avisa si la escena guardada ya no coincide con lo que genera el script. El orden es el de las llamadas del script; con `e.etapa('Empalizada')` se marcan etapas (una pausa de 1,1 s y el nombre de la etapa en cada paso, como en `campamento_romano`); sin etapas hay una pausa corta cada vez que cambia el tipo de objeto. Con `e.registro = True`, `construir.py` lo escribe también en una ejecución normal.
- **Escenas hechas a mano y piezas** (`python tools/escenarios/registros_de_escenas.py`, `--todas` para rehacer): leen los JSON de `Escena/` y `Piezas/` y escriben un registro con sus objetos en el orden de la lista. Se saltan las escenas con menos de 3 objetos (por ejemplo, una iglesia hecha de una sola pieza).
- **Ritmo:** 260 ms por objeto y 600 ms al principio; con la velocidad 4× una escena de 90 objetos dura unos 8 s.
- **Comprobado:** los 54 registros, aplicados con el mismo código que la aplicación (`applyOps`), reconstruyen exactamente la lista de objetos de su escena.
- **Límites:** el orden de las escenas hechas a mano es el de la lista, que puede no ser el orden real en que se hicieron; el orden de las generadas es el del script y no el que seguiría una persona; no incluye la cámara ni los avatares.
- **Vídeo de la construcción** (`python tools/grabar_construcciones.py`): graba varias escenas construyéndose, una detrás de otra, en un solo `.mp4` (`Videos/construcciones.mp4`; `--escenas a,b,c`, `--velocidad 1|2|4`, `--maximo` para pruebas, `--vista` para ver solo una imagen de cada escena). Por escena: carga una copia temporal de la escena (los archivos no cambian), carga su registro, lo reproduce y saca un fotograma del lienzo cada 1/30 s con un reloj falso (como `tools/grabar_toma.py`); empieza con el piso vacío y su título y acaba con 3 s de obra terminada. Reglas del vídeo: **cada escena conserva su ambiente** (tipo de piso, forma, colores, cielo y luz) pero el **escenario mide lo mismo en todas** (`--tablero`, radio 40); la cámara es **un único plano maestro** (`--cam-dist` 80, `--cam-alt` 33, `--cam-fov` 52, `--cam-objetivo` 0,8,3) que **gira a velocidad constante** (`--vel-camara`, 8 °/s; a 30 o más da mareo) con una orden `camera.orbit` del guion, y **cada escena empieza en el ángulo en que terminó la anterior**, así que el giro es continuo a través de los cortes (en las diez por defecto, de 0° a 806°); cada avatar lleva el **vestuario** de su escena (tabla `VESTUARIOS` del script, con la ropa de `clothes.js`). Las diez por defecto son campamento romano, Egipto, templo budista, Grecia, parque europeo, aldea medieval, patio de castillo, templo japonés, foro romano y río con puente (98 s a 4×, unos 15 min de grabación). Límites: el tamaño común y el plano maestro se aplican solo al vídeo (no son una norma del programa); las escenas con objetos más allá del radio 40 (Egipto, parque europeo) se salen del piso y, al girar, la cámara pasa cerca de lo más alto; sin sonido ni transiciones, solo cortes; no hay toga, coraza ni kimono.

