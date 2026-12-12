# Spec — Escenario compuesto (piso, fondo, luz, objetos y cámara)

> **Pestaña `scene`** (llamada **Entorno**, grupo Mundo, barra derecha) · panel `panels/SceneTab.jsx` (+ `SceneFile.jsx`) · código en `floors.js`, `lights.js`, `backgrounds.js`, `SceneBackground.jsx`, `ParametricBackground.jsx`, `BackgroundPanel.jsx`, `ground.js`, `walls.js` (paredes y zócalo del fondo «sala»), `baseScenes.js`, `state/sceneFile.js`.

> **Estado (2026-12-06): implementado salvo E6.** E0–E5 y E7 están hechos (archivo de escena, luz, piso, objetos, apoyo en objetos, cámara y varios avatares); falta la unión piso–fondo (E6). La propuesta original queda como diseño de referencia; el estado de cada fase está en la tabla de fases (§9) y en las notas «hecho» de esta spec y de [objetos.md](objetos.md), [camara.md](camara.md) y [avatares.md](../../izquierda/elenco/avatares.md). Supone que la cuarta parte que faltaba en el planteamiento («piso, fondo y objetos») es la **iluminación**; la cámara se añade como quinta pieza porque ya existe y también se guarda con la escena. Si la cuarta parte era otra cosa, solo cambia §3.3.
>
> Sustituye en lo que toca a la composición a [escenarios_fondo.md](../../historico/escenarios_fondo.md) (histórica) y amplía [fondos_parametricos.md](fondos_parametricos.md) y [coordenadas.md](../../transversal/coordenadas.md) (§3 y §5).

**Criterio de aceptación general:** el usuario compone una escena (por ejemplo un dojo con tatami, una columna y una luz de tarde), la guarda en un `.json`, la carga en otra sesión y obtiene lo mismo, con el avatar apoyado sobre el suelo o sobre un objeto.

---

## Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Guardar / cargar escena** | `Escena nueva` (partidas de construcción), nombre, `↓ Guardar` / `↑ Cargar` y «☁ Biblioteca»; formato en [archivo.md](../../transversal/archivo.md) |
| **Islas del vacío** | Casilla «Aparecen islas flotantes alrededor del piso» y semilla (`wild`, en el archivo de escena; sin el campo, apagadas). Ver «Islas del vacío» más abajo |
| **Piso** | 12 puntos de partida y los 7 tipos (liso, tablero, tablas, baldosas, tatami, terreno, rejilla), tamaño, forma, borde, aspereza, sombra y color |
| **Luz** | 7 puntos de partida y las luces ambiente, principal (con sombra) y de relleno |
| **Fondo** | Oscuro, Estudio, Gris suave, Color libre, Transparente y Paramétrico (cielo, sala, degradado; [fondos_parametricos.md](fondos_parametricos.md)) |

## 1. Qué hay hoy (implementado)

Valores reales del código, en `src/SceneBackground.jsx`, `src/ground.js` y `src/Stage.jsx`.

| Parte | Hoy |
|---|---|
| **Escenario** (`STAGES`) | Solo `floor`. Disco de radio `STAGE_RADIUS = 25` en `GROUND_Y = 0`, color `#5b6784`, `roughness 0.9`, difuminado hacia el borde con un `alphaMap` radial (blanco → `#aaa` al 55 % → negro). |
| **Sombra** | Un segundo disco con `shadowMaterial` (opacidad 0.6) y una luz direccional de intensidad 0.01 que solo existe para generar el mapa de sombras (4096², `bias −0.0004`, cámara de sombra ±25, `far 45`). |
| **Luces** | Hemisférica `#ffffff`/`#8a7f78` (0.75), direccional `[3, 4, 5]` (1.9) y direccional de relleno `[−4, 1, 3]` (0.55, `#8fb0ff`). Cada fondo define tres multiplicadores (`hemi`, `dir1`, `dir2`); no hay controles propios. |
| **Fondo** (`BACKDROPS`) | Seis: Oscuro, Estudio, Gris suave, Color libre, Transparente y Paramétrico. Los CSS los pinta el contenedor `.stage` con el lienzo transparente; el paramétrico es un shader a pantalla completa. **Es 2D y no conoce la perspectiva ni el suelo.** |
| **Cámara** | Cuatro vistas fijas (`VIEWS`): cara, busto, completo, escenario; la órbita está limitada (`minDistance 3.6`, `maxDistance 45`). |
| **Anclaje** | Cinemático, en `Body2.jsx`: sube o baja al avatar hasta que su punto más bajo toque `groundY`, un **escalar** (0). |
| **Avatar en el escenario** | `avatarX`, `avatarY`, `avatarYaw`; un solo avatar. |
| **Archivos** | Avatar, postura, secuencia, emoción y ropa, cada uno en `.json`. **No hay archivo de escena.** |

## 2. Lo que falta para poder componer

| # | Hueco | Consecuencia hoy |
|---|---|---|
| 1 | No hay iluminación propia | Un atardecer, una noche o un interior se ven igual; los multiplicadores dependen del fondo. |
| 2 | Piso único y liso | Un solo color, sin material, forma ni tamaño; el borde se difumina en vez de terminar. |
| 3 | Piso y fondo no se unen | El disco acaba y detrás hay una imagen plana: la costura se ve y no hay horizonte. |
| 4 | No hay objetos | No se puede poner una silla, una columna ni una plataforma. |
| 5 | El anclaje solo conoce el suelo | El avatar no puede sentarse ni subir a un escalón. |
| 6 | Las cámaras no se guardan | Cada vista es fija; no hay encuadres propios. |
| 7 | Sin archivo de escena | Nada de esto se podría reutilizar ni pedir desde el backend. |
| 8 | Un solo avatar | Una escena compuesta pide varios (ver coordenadas.md §6). |

## 3. Modelo de datos

La escena es **un objeto único**, igual que el estado del avatar, para que se guarde, se cargue y se envíe por el backend como una sola cosa.

```jsonc
{
  "v": 1,
  "type": "scene",
  "name": "dojo",
  "floor":    { … },     // §3.1
  "backdrop": { … },     // §3.2
  "light":    { … },     // §3.3
  "objects":  [ … ],     // §3.4
  "camera":   { … }      // §3.5
}
```

Coordenadas: las del escenario (coordenadas.md §3): **X derecha, Y hacia dentro, Z arriba, suelo en Z = 0**, giro en grados. El código sigue en Y arriba (`X→x`, `Y→−z`, `Z→y`). Las unidades son las de three.js, sin relación con metros.

### 3.1 Piso (`floor`)

| Campo | Tipo | Valor de partida | Descripción |
|---|---|---|---|
| `shape` | `disc` \| `square` | `disc` | Forma. |
| `size` | número | 25 | Radio (disco) o semilado (cuadrado). |
| `material` | id | `plain` | Catálogo (tabla de parámetros): `plain`, `wood`, `stone`, `grass`, `tatami`, `checker`. Procedurales, sin archivos. |
| `color` / `color2` | `#rrggbb` | `#5b6784` | Colores base y secundario del material. |
| `roughness` | 0–1 | 0.9 | |
| `edge` | `fade` \| `cut` \| `island` \| `horizon` | `fade` | `fade` es la bruma (el borde se difumina, el piso no tiene volumen); `cut` lo corta; **`island` (2026-12-08)** le da cuerpo: losa de grosor `thick` y roca que cuelga de profundidad `depth` y color `rock` (cono invertido en el disco, escalones en el cuadrado), la misma receta que la isla flotante; solo es aspecto, el soporte sigue siendo la cara superior y bajo el piso no se pisa nada. `horizon` lo funde con el fondo (§3.2, pendiente). |
| `shadow` | 0–1 | 0.6 | Opacidad de la sombra proyectada. |

*Las cantidades marcadas «de partida» salvo las que aparecen en §1 son estimaciones a ajustar al implementar.*

### 3.2 Fondo (`backdrop`)

Es el contrato actual sin cambios: `{ id, color, background: { v: 1, type, params } }`. Se añade solo:

- `horizon`: altura de la línea del horizonte en pantalla (0–1) y color de niebla, para que el piso con `edge: "horizon"` se funda con el fondo.

### 3.3 Luz (`light`)

Hoy la luz depende del fondo. Pasa a ser propia, con los multiplicadores actuales como valores de partida.

| Campo | Tipo | Descripción |
|---|---|---|
| `preset` | id | `studio`, `day`, `sunset`, `night`, `indoor`; rellenan el resto. |
| `ambient` | `{ sky, ground, intensity }` | Equivale a la hemisférica (hoy `#ffffff`, `#8a7f78`, 0.75). |
| `key` | `{ azimuth, elevation, intensity, color, shadow }` | Luz principal. Hoy: posición `[3, 4, 5]`, intensidad 1.9. |
| `fill` | `{ azimuth, elevation, intensity, color }` | Relleno. Hoy `[−4, 1, 3]`, 0.55, `#8fb0ff`. |

**Cambio técnico necesario:** hoy la sombra sale de una luz casi apagada y de un `shadowMaterial`. Con objetos que proyectan sombra hace falta que la luz principal (`key`) proyecte de verdad, con su cámara de sombra ajustada al tamaño del piso.

### 3.4 Objetos (`objects[]`)

> **Desarrollado en [objetos.md](objetos.md)** (2026-12-05): catálogo de tipos paramétricos en cinco categorías, instancias, superficies de apoyo y fases O0–O5. La tabla de abajo es el planteamiento original y queda sustituida por esa spec; la primitiva libre sobrevive como el tipo «Bloque» de Estructuras.

Piezas primitivas combinables; no hay modelos importados.

| Campo | Descripción |
|---|---|
| `id`, `name` | Identificador y nombre. |
| `kind` | `box`, `cylinder`, `sphere`, `cone`, `wedge` (cuña, para rampas). |
| `pos` | `[x, y, z]`; `z` es la altura de la **base**. |
| `rest` | Si es `true`, la base se apoya en el suelo y `z` se ignora. |
| `yaw` | Giro sobre la vertical, en grados. |
| `size` | `[sx, sy, sz]`. |
| `color`, `roughness` | Material liso. |
| `solid` | Si el avatar puede apoyarse en su cara superior (§4). |
| `group` | Opcional: id de un grupo, para mover varias piezas juntas. |

Alturas de referencia para dimensionar (derivadas de coordenadas.md §2; el avatar por defecto mide unos 6.4): rodilla ≈ 1.4, cadera ≈ 2.9, centro de la cabeza ≈ 5.4. Una silla tendría el asiento hacia 1.4; una mesa, hacia 2.9.

### 3.5 Cámara (`camera`)

`{ views: { id: { pos, fov, target } }, active }`. Las cuatro vistas actuales son las de partida; el usuario puede guardar encuadres nuevos.

## 4. Apoyo del avatar en objetos

Hoy `Body2.jsx` recibe `groundY`, un número. Para que el avatar se siente o suba a un escalón, el anclaje debe preguntar **la altura del soporte bajo cada punto de contacto**.

- Se sustituye el escalar por una función `supportHeight(x, y)` que devuelve la mayor altura de cara superior entre el suelo (0) y los objetos con `solid: true` bajo ese punto.
- Los puntos de contacto son los actuales (suela del pie con 4 puntos, pelvis, muslos, rodillas, pantorrillas y hombros). Cada uno se compara con **su** soporte, no con uno común.
- **Límites de esta fase:** solo cuenta la cara superior de cajas, cilindros y cuñas; **no hay colisión lateral** (el avatar atraviesa una pared de lado) ni entre avatares. Es el cambio más delicado del plan porque toca el bloque de anclaje de `Body2.jsx`.

## 5. Interfaz

Pestaña **Escena** de la barra izquierda, con secciones cerradas al abrir (acordeón):

1. **Piso:** el catálogo de §3.1. La actual «Escenario» pasa a llamarse así.
2. **Fondo:** como ahora.
3. **Luz:** preset y deslizadores de §3.3.
4. ~~**Objetos**~~ → **pestaña propia al mismo nivel que Escena** (ver [objetos.md](objetos.md) §7).
5. **Cámara:** vistas y «Guardar encuadre actual».
6. **Guardar / cargar escena:** `.json`; también en el menú Archivo.

## 6. Archivo y backend

- Archivo independiente `{ v: 1, type: 'scene', … }`, validado contra los catálogos al cargar (como `state/outfitFile.js`): ids desconocidos, números fuera de rango o colores mal formados se descartan, no rompen la escena.
- La escena es **estado del frontend**; el backend solo dice *qué* (por ejemplo «luz de atardecer», «pon una silla») con una herramienta del LLM, y el frontend decide *cómo*. Entra en el tercer contrato de [arquitectura.md](../../transversal/arquitectura.md) cuando se haga B1.

> **E2 parcial (2026-12-05):** el piso ya está implementado con una variante: `src/floors.js` (catálogo con `params`, `period` y `draw`, mismo patrón que `backgrounds.js`), 7 tipos —`plain`, `checker`, `boards`, `tiles`, `tatami`, `terrain`, `grid`—, 12 puntos de partida y los parámetros comunes `size`, `shape` (`disc`/`square`), `edge` (`fade`/`cut`), `roughness` y `shadow`. Los colores van como `color`/`color2` por tipo, no como un par común. Falta guardarlo en el archivo de escena (E0) y el borde `horizon` (E6).

> **Fondo: cielo implementado (2026-12-05).** Tipo `sky` en `backgrounds.js` (cúpula con degradado, sol, nubes y estrellas) y cinco puntos de partida. Las **siluetas de horizonte** (montañas, colinas, ciudad, bosque) también están hechas, como parámetros del mismo tipo `sky`. El **interior** (tipo `room`: paredes lisa, shoji, madera y ladrillo, zócalo, techo, cinco puntos de partida) también está hecho. Siguen pendientes los huecos (ventanas y puertas) y los fondos abstractos de fondos_parametricos.md. La niebla automática del piso hacia el horizonte (E6) no está hecha: hoy el borde difuminado del piso deja ver el color «más allá del piso» del cielo.

> **Mis mundos (2026-12-12):** en «Guardar / cargar escena», con sesión de jugador, `panels/MyWorlds.jsx` y `state/worlds.js` guardan la escena en la cuenta (hasta 20, 4 MB cada una; guardar con un nombre existente la sustituye tras confirmar, con control de versión), la abren y la borran. Detalle del servidor en [cuentas_y_datos.md](../../transversal/cuentas_y_datos.md). Sin cuenta (modo administrador) no aparece.

> **E0 hecho (revisado 2026-12-06):** `state/sceneFile.js` y `panels/SceneFile.jsx`. El archivo `{ v: 1, type: 'scene', … }` guarda `stage`, `floor`, `light`, `objects`, `avatars` (el reparto), `camera`, `script` y `backdrop` (id, color y fondo paramétrico), todo validado al cargar; `objects`, `avatars`, `camera` y `script` son opcionales (una escena sin `avatars` deja los que haya). **Difiere de §6:** la escena no es un único estado: son varios estados de `App.jsx` (`backdrop`, `floor`, `light`, `objects`, reparto, `camera`, guion) que se juntan en un objeto `scene` solo al guardar. Cargar una escena sin historial de construcción usa `loadObjects` (ver [objetos.md](objetos.md)).

> **E1 hecho (2026-12-05):** `src/lights.js` con parámetros planos (`ambient`, `skyColor`, `groundColor`, `keyInt`, `keyColor`, `keyAz`, `keyEl`, `keyShadow`, `fillInt`, `fillColor`, `fillAz`, `fillEl`), siete puntos de partida y la luz principal proyectando la sombra real; el archivo de escena guarda `light`. Difiere de §3.3 en que los parámetros son planos y no anidados (`ambient`/`key`/`fill`). Los fondos ya no escalan las luces.

## 7. Fases

| Fase | Contenido | Criterio de aceptación | Estado |
|---|---|---|---|
| **E0** | Estructura `scene` (estado único), `sceneFile.js` y botón de guardar/cargar. Sin cambio visual. | Guardar, recargar y cargar da exactamente la escena de hoy. | Hecho |
| **E1** | Luz propia con presets y deslizadores; la luz principal proyecta sombra real. | Cambiar de `day` a `night` cambia color y sombras; con el preset `studio` el aspecto es el de hoy. | Hecho |
| **E2** | Piso con material, forma, tamaño y borde. | Los seis materiales se ven sin costuras; el avatar sigue apoyado en Z = 0. | Hecho (7 tipos de piso) |
| **E3** | Objetos primitivos con colocación, giro, tamaño, color y sombra; guardados en la escena. | Una mesa de cuatro patas y un tablero se compone y se guarda. | Hecho (43 tipos, ver objetos.md) |
| **E4** | Anclaje a superficies de objetos (§4). | El avatar se sienta en un cubo a altura de rodilla y sus nalgas y pies no atraviesan el objeto. | Hecho |
| **E5** | Cámara: encuadres guardados. | Guardar un encuadre y volver a él da la misma vista. | Hecho (camara.md) |
| **E6** | Unión piso–fondo (`horizon`). | No se ve costura entre el borde del piso y el fondo en la vista «Escenario». | **Pendiente** |
| **E7** | Varios avatares (coordenadas.md §6). | Dos avatares en una escena, cada uno con su suelo derivado. | Hecho (avatares.md) |

Orden: E0 primero (todo lo demás se guarda en ella); E1 y E2 después, porque cuestan poco y cambian mucho; E3 y E4 son lo más grande.

## 8. Decisiones y preguntas abiertas

**Decisiones**
- La escena es un único objeto, como el avatar.
- Escenario (3D) y fondo (2D) siguen separados; la luz deja de colgar del fondo.
- Objetos solo primitivos, sin modelos importados ni texturas de archivo: es reproducible, funciona offline y se guarda como JSON.
- Sin física ni colisión lateral; el soporte se calcula por contacto, como el suelo.

**Abiertas**
- ¿Cuarta parte distinta de la luz? (ver el aviso del principio.)
- ¿El avatar puede estar *dentro* de un objeto (atravesarlo)? Se propone permitirlo y avisar en la interfaz.
- Rendimiento de las sombras con varios objetos: el mapa actual es de 4096²; se medirá en E1.
- ¿Los objetos se pueden animar (una puerta que se abre)? Fuera de este alcance.

> **E7 hecho (revisado 2026-12-06):** varios avatares (hasta 6) con uno seleccionado, pestaña Avatares, reparto en el archivo de escena, selección con clic (A4), una secuencia por avatar que se reproduce por su cuenta (A5) y emoción y reacciones por avatar (A6); ver [avatares.md](../../izquierda/elenco/avatares.md).

> **E5 hecho (2026-12-05):** encuadres guardados, recorrido de planos y «Reproducir escena»; ver [camara.md](camara.md). La cámara va en el archivo de escena (`camera`). Difiere de §3.5 en que los encuadres son una lista con `id` y el recorrido es aparte (`track`), y en que se guardan en coordenadas del escenario.

## Islas del vacío (hecho, 2026-12-08)

Islas flotantes que **aparecen solas** alrededor del piso, al azar, y se van al cabo de un rato (`src/wildIslands.js`). No son objetos de la escena: no se guardan, no cuentan en los 100 y no se editan. Salen de una **semilla** (`wild.seed`, 0–999, en el archivo de escena junto a `wild.on`) y del **reloj de la escena**, así que con la misma semilla y el mismo reloj salen las mismas (grabación reproducible). Una escena sin el campo `wild` las tiene apagadas, para no cambiar las escenas ni los vídeos anteriores; una escena nueva (las del bloque «Escena nueva» y «↺ Base») las trae encendidas: con una semilla al azar la primera y con la 7 la segunda.

- **Forma:** siempre **cuadradas**, de **10 a 20** u de lado, con la cara superior **a la altura del piso** (el avatar pasa de una a otra andando o saltando el hueco) y sin vaivén vertical. Losa de 0,5 u con roca que cuelga debajo. Su `lift` es `−grosor` (altura negativa; ver `liftMin` en objetos.md).
- **Cuántas:** de **0 a 3** a la vez (`LANES = 3`). Cada carril alterna ciclos de `CYCLE = 150` s (los tres desfasados un tercio) y en cada ciclo, con probabilidad `FILL = 0,7`, hay una isla que nace en un instante al azar y vive de `LIFE_MIN = 70` a `LIFE_MAX = 120` s. Sobre 10 horas simuladas: ninguna el 9 % del tiempo, una el 47 %, dos el 38 %, tres el 6 %. Crecen al llegar y se encogen al irse (`FADE = 3` s).
- **Alcanzables (15 %):** a cada isla se le tira un dado con `ACCESS = 0,15`. La que sale «alcanzable» tiene una trayectoria cuyo borde pasa a menos de `REACH = 3,5` u del borde del piso durante al menos `NEAR_S = 4` s, y nunca más cerca que `MIN_GAP = 0,5` u. El generador prueba hasta 40 candidatas hasta que la trayectoria evaluada (muestras cada 0,5 s sobre toda su vida, con la geometría real de la losa cuadrada contra el piso: `wildGap`) cumple lo que le tocó. Sobre 260 islas salió el 14,2 %.
- **El otro 85 %:** pasa siempre a más de `FAR_GAP = 6,5` u del piso. Se ven y no se pueden coger: paisaje y señuelo (y motivo para los futuros objetos flotantes que llevan más lejos).
- **Apoyo:** el avatar se apoya en ellas y viaja encima como en cualquier isla (`supports.js`). Cuando una isla se va sola con el avatar encima, este se queda sin suelo y cae. Si se **captura**, los avatares que iban encima pasan al punto más cercano del piso (a 1,5 u del borde) y no caen.
- **Captura:** con el avatar seleccionado a ≤ 3 u del borde de la losa (distancia hasta el rectángulo) y a una altura que alcance (±2,5 u), el aviso «Mantén C para capturar la isla» aparece en el lienzo; mantener **C** 1,5 s llena el indicador y la isla pasa al **arsenal** (`CaptureController` en `Stage.jsx`). Soltar C o alejarse reinicia el indicador.
- **Límites:** las capturadas en la sesión no vuelven (se vacía la lista al cambiar de semilla o de escena); el arsenal no viaja con la escena (se guarda aparte, Objetos → Arsenal); una isla colocada desde el arsenal nace **quieta** y con la cara superior al nivel del piso (`lift = −grosor`, ver `liftMin` en objetos.md), para que los objetos que se pongan encima, a altura 0, queden apoyados y no enterrados; si se activa «Se mueve sola» esos objetos se quedan atrás (solo el avatar viaja con la isla); no hay todavía límite de cadencia contra el abuso ni coste de revivir; sin colisión lateral. Con un piso de radio 40 las islas de 20 de lado quedan en el borde de lo posible (`POS_MAX = 60`).
