# Spec — Página de inicio

> **Estado: hecha la página (2026-12-10); las cuentas no.** La pantalla, el idioma y el modo administrador funcionan. Entrar y crear cuenta ya tienen formulario y validación, pero el servidor todavía no tiene los endpoints (fase A0, abajo): hasta entonces responden «Las cuentas todavía no están disponibles en este servidor». Contexto: [inventario.md](inventario.md) (carpeta por jugador) y [creaciones_y_misiones.md](creaciones_y_misiones.md).

## Qué es
Una pantalla antes de la aplicación (`Root.jsx`: sin sesión → `home/Home.jsx`; con sesión → `App.jsx`). Detrás corre **el propio motor del juego** con seis escenarios y avatares paseando mientras la cámara gira; delante, el titular, las entradas y el selector de idioma. Es el escaparate: lo que se ve es lo que el jugador va a poder hacer.

- **Escenas** (`home/homeScenes.js`): lago, Egipto, templo japonés, calle de noche, costa y plataforma entre estrellas; salen de `Escena/` (se incluyen en el `index.html`, unos 80 kB más). Casi ninguna escena de ejemplo trae avatares, así que se reparten ocho de `Avatars/` con ropa al azar, cada uno con una **ruta circular** (`route`, `routeLoop`) por el centro libre de radio 9, y de vez en cuando alguien saluda. Cada 17 s se pasa a la siguiente con fundido (también se puede elegir con los puntos de abajo). Cámara en órbita con `rigRef.orbit` (`cam` de cada escena: radio, altura, velocidad y sentido).
- Usa `Stage.jsx` tal cual, sin ratón ni ayudas (`pointer-events: none`, sin `onSelect…`): no hay una segunda implementación del lienzo. El escenario se desplaza al 22 % derecho de la pantalla (con máscara de degradado) para que los personajes no queden bajo el texto; en pantallas estrechas ocupa todo.
- **Idiomas** (`i18n.js`): español, inglés y francés; el idioma sale del navegador la primera vez y se recuerda (`localStorage`, `avatar3d.lang`: es una comodidad, no un dato del jugador). `useLang()` → `{ lang, setLang, t }`; si falta un texto en un idioma se usa el español. **Solo la página de inicio está traducida**; el resto de la aplicación sigue en español (traducirla es una tarea aparte).
- **Entradas:** «Entrar», «Crear cuenta» y «Modo administrador».

## La exposición: las ocho tarjetas
Las tarjetas de abajo (Tu avatar · Tus objetos · Tus mundos · Tus posturas · Tus acciones · Tus coreografías · Tus historias · Tu taller) son botones (`role="tab"`): cada una cambia el texto de la izquierda (titular, introducción y cuatro puntos, en los tres idiomas: `topics` en `i18n.js`) **y lo que hace el escenario de detrás**, con el propio motor:
| Tarjeta | Qué pasa detrás |
|---|---|
| Tu avatar | un **estudio** fijo (`estudio_fotografico.json`, fuera de la rotación) y un solo avatar que enseña seis actos de tres cambios cada uno (1,9 s por cambio): forma de la cabeza, peinado, ropa, emociones, cuerpo (largo de piernas y hombros) y postura (Kiba, Tsuru, Zenkutsu). Un rótulo a la derecha marca el acto. Cámara en primer plano para cara, peinado y emociones y de cuerpo entero para el resto, **balanceándose delante** del avatar (`arc`): no da la vuelta, porque detrás del estudio hay paneles y lámparas |
| Tus objetos | el estudio, sin avatares (`home/showcase.js`). **Primera parte (~29 s):** 17 objetos base de uno en uno (muebles, estructuras, naturaleza, aparatos, animales, vehículos y cuatro formas curvas), cada uno cae al aparecer y algunos cambian de forma mientras se miran (la columna crece, la escalera suma peldaños, la proa del casco se afila, el tubo se curva, la forma redondeada pasa de caja a diamante); un rótulo dice la categoría y el nombre. **Segunda parte (~12 s por pieza):** las seis piezas (galeón, iglesia, cohete, biplano, templo, constelación) se arman reproduciendo su registro de `Registros/` comprimido a 8 s, cada objeto cae desde arriba, con un contador de materiales («54 × Bloque · 2 × Forma redondeada · 1 × Casco…») y una barra de avance; la gravedad está desconectada (`noGravity`). La cámara se balancea delante (`arc`), igual que en «Tu avatar». Todo se repite sin fin |
| Tus posturas | el estudio, un avatar con ropa deportiva (`home/posturas.js`): toma cada 1,5 s una postura hecha, 4 de base, 7 de karate, 3 golpes de puño, 3 patadas (el paso más extremo de cada secuencia) y 2 pasos de cada uno de los 11 bailes (38 en total; llegan con su propia rapidez `sp`). Un rótulo da la familia, el nombre y los **cuatro ángulos principales** («Rodilla der. −75°…», `mainJoints`: los de más de 14°, con nombres traducidos en `joints`), que es la idea de la tarjeta: una postura es un conjunto de ángulos. Cámara de cuerpo entero balanceándose delante |
| Tus acciones | el estudio, un avatar y un compañero quieto a un lado (`home/Home.jsx`, efecto de «acciones»): en bucle y de una en una, **caminar, trotar, correr, ir sigiloso** (la marcha procedural en una ruta circular), **saltar** (dos saltos), **saludar**, **girarse hacia alguien** (`turnTo`), **seguir una ruta** de cinco puntos, cuatro gestos (**reverencia, asentir, negar, señalar**) y **agacharse y levantarse** (los de `gestures.js`, hechos de pasos de postura) y una **patada frontal (mae-geri) y un golpe de puño (oi-zuki)** como secuencias de cinco posturas (de `Postura y posicion/`, vía `ACTION_SEQS`). Cada una empieza desde el centro y quieta. El rótulo dice si se calcula a cada instante, si está hecha con posturas o si es una cadena de cinco, que es la distinción de la tarjeta |
| Tus coreografías | el dojo (`Escena/escena4_kata.json`, en versión ligera `src/home/kata.json`, generada con `tools/home/kata_para_inicio.py`): **cuatro avatares hacen a la vez la kata Ananku** (28 pasos, 21,2 s; la misma secuencia relativa en los cuatro, cada uno desde su sitio con `placeSteps`; cada paso aplica la postura, la posición y, si la lleva, la cara). La cámara salta entre los cuatro encuadres guardados en la escena (`flyTo` de 1,6 s). Un rótulo dice «Kata Ananku · n / 28» y la técnica (los términos japoneses se dejan; las pocas palabras en español se traducen con `kataWords`). Al acabar espera 2,6 s y repite. Sin música |
| Tus mundos | **sin avatares**: se ejecuta el **plano** de cada mundo, su registro de construcción de `Registros/` (`parseLog` + `applyOps`, comprimido a 9 s), y los objetos van cayendo desde arriba (`fallStore`) mientras la cámara los mira desde lo alto; un rótulo muestra «Ejecutando el plano · n / total». Al terminar se contempla 4,5 s y pasa al siguiente mundo (los seis de la rotación). `Stage` recibe `noGravity` para que el pase de gravedad no toque lo que aún se está construyendo |
| Tus historias | calle de noche con bandas de cine y «● REC»; la cámara cambia de toma cada 3,3 s con un golpe de zoom (`rig.orbit` + `rig.punch`) |
| Tu taller | la plataforma entre estrellas, con la etiqueta **Próximamente**: misiones, planos y mercado son todavía diseño ([creaciones_y_misiones.md](creaciones_y_misiones.md)) |

Volver a pulsar la tarjeta, o «← Inicio», vuelve al titular; elegir un punto de la barra de escenas también. Cada exposición lleva «Crear cuenta» y «Entrar». Los textos solo afirman lo que el juego ya hace (p. ej. el vídeo se exporta «con una herramienta aparte» porque grabar desde la aplicación aún no existe).

## Modo administrador
Taller sin cuenta, el de siempre (jugador `local` del servidor). Solo aparece si:
- el servidor lo abre: `GET /api/salud` devuelve `admin: true` (variable `AVATAR3D_ADMIN=1`; `iniciar.bat` la pone, el VPS **no**), o
- no hay servidor y se está en desarrollo (`vite dev`) o con el archivo abierto en local (`file:`).

En el VPS (con servidor y sin la variable) el botón no sale. **Límite:** hoy el servidor no impide a nadie usar el inventario de `local` por la API; el cierre real del modo administrador llega con la A1 (la API sacará el jugador de la sesión). La sesión de administrador se recuerda mientras dure la pestaña (`sessionStorage`, `avatar3d.session`) para no volver al inicio en cada recarga; para volver a la página de inicio, una pestaña nueva.

## Cuentas (A0, pendiente)
Contrato que ya espera `state/account.js`:
```
POST /api/cuentas/registro  { nombre, clave } → 201 { codigo, nombre }   409 repetido   422 datos no válidos
POST /api/cuentas/entrar    { nombre, clave } → 200 { codigo, nombre }   401 credenciales   429 demasiados intentos
```
- **Nombre:** 3–24 letras, números, guion o guion bajo. **Contraseña:** 8 caracteres como mínimo. Se validan en el cliente y de nuevo en el servidor.
- **Código de jugador** aleatorio (`J-7K3F9Q2M`), no derivado del nombre: la carpeta es `<DATOS>/jugadores/<codigo>/` y no depende de lo que escriba el usuario.
- Contraseña con `hashlib.scrypt` (sin dependencias nuevas); sesión en cookie `HttpOnly` + `SameSite` con token aleatorio que guarda el servidor con su caducidad; límite de intentos por nombre e IP. Cuentas y sesiones en SQLite (`cuentas.db`); los documentos del jugador siguen en archivos `.json`.
- Sin correo: si se olvida la contraseña no hay recuperación (se avisa en el formulario). Antes de abrir cuentas en el VPS hace falta **HTTPS**.
- Carpetas del jugador y qué escribe solo el servidor (cartera, materiales, misiones, blueprints): ver el diseño en [creaciones_y_misiones.md](creaciones_y_misiones.md) y [inventario.md](inventario.md). El jugador no descarga ni importa archivos: todo pasa por la API.

### Fases
| Fase | Qué | Prueba |
|---|---|---|
| A0 | Backend: cuentas, scrypt, sesiones, esqueleto de carpetas, modo administrador por variable | TestClient: registro, entrada, salida; contraseña mala; 429; administrador cerrado sin variable |
| A1 | Inventario por sesión (`/api/yo/...`) en lugar del jugador en la URL | un jugador no ve ni pisa el de otro |
| A2 | `Root.jsx` con sesión real (cookie) y botón de salir | Playwright: crear, salir, entrar |
| A3 | Escenas, avatares y piezas del jugador en su carpeta | guardar, salir, volver a entrar |
| A4 | Despliegue con HTTPS y administrador cerrado | prueba en Docker |

## Verificado (Playwright sobre `dist/index.html`)
Las exposiciones (cambio de escena, avatar que cambia, bandas de cine, etiqueta «Próximamente»), volver al inicio y pasar de una exposición al formulario. Las seis escenas se ven y cambian con fundido; avatares caminando y saludando; español, inglés y francés (y detección del idioma del navegador); formulario con errores de validación; modo administrador entra a la aplicación y sobrevive a recargar; móvil de 390 px sin desbordes; sin errores de consola. **No verificado:** servidor de cuentas (no existe), rendimiento en equipos modestos (el lienzo es el mismo que el del editor), accesibilidad más allá de `aria-label`, `aria-pressed` y `prefers-reduced-motion`.

**Tus coreografías (2026-12-11):** verificado con Playwright el recorrido completo de la kata (rótulo y técnica en cada paso, cámara que salta entre los cuatro encuadres, repetición) en español, inglés y francés, y en móvil sin desbordes. **Límites:** solo hay una coreografía (la salsa está como datos sueltos en `salsa.js`, sin escena montada); la kata es una versión propia, no la oficial de Jyoshinmon (así lo dice el texto); si se cambia `Escena/escena4_kata.json` hay que repetir `kata_para_inicio.py`; no hay música; la sincronía es la de los temporizadores del navegador (se reinicia en cada vuelta).

**Tus posturas (2026-12-11):** verificado con Playwright el recorrido (rótulo con nombre y ángulos de cada postura, avatar que cambia de postura, de las de base a los pasos de baile) y la fila de siete tarjetas. **Límites:** con siete tarjetas la fila queda apretada (el título de «Tu taller» se parte en dos); los ángulos se muestran en grados con el signo del panel de posturas (derecha = +x); no se ha comprobado en inglés y francés el rótulo de las posturas, solo las tablas.

**Tus acciones (2026-12-11):** verificado con Playwright el recorrido completo (caminar, trotar, correr, sigiloso, saltar, saludar, girarse, ruta, gestos, agacharse, patada y golpe) con su rótulo y sin errores de consola. Con ocho tarjetas la fila solo muestra el **título** de cada una; la descripción sale al pasar el ratón (`title`) y en el panel de la izquierda. **Límites:** no se ha comprobado visualmente cada acción (en las capturas se ve la marcha, el salto, el giro hacia el compañero y los gestos, pero no la patada y el golpe a mitad de movimiento); el compañero se queda quieto; no hay teclado en la página (la tarjeta «Pruébalo», que dejaría manejar al avatar, sigue pendiente).
