# Roadmap · Face3D

Documento vivo: **única fuente de verdad sobre qué está hecho y qué toca ahora**. Se actualiza al cerrar cada tarea (marcar `[x]`, anotar fecha y commit). Si algo de aquí contradice el código, el roadmap está mal: corregirlo en el mismo momento.

Última revisión: 2026-12-07 (rama `feature/interfaz`).

Leyenda: `[x]` hecho · `[ ]` pendiente · 🔶 en curso · ⏸ bloqueado · 📝 solo diseño o spec

Índice de documentos (organizados como el menú): [README.md](README.md); matriz de trazabilidad: [FEATURES.md](FEATURES.md) (`python tools/docs/comprobar_docs.py`). Documentos relacionados: [arquitectura.md](transversal/arquitectura.md) (backend, contratos) · [proyecto_flame.md](transversal/proyecto_flame.md) (fábrica de avatares) · [coordenadas.md](transversal/coordenadas.md) · [tipos_de_cabeza.md](izquierda/avatar/tipos_de_cabeza.md) · [escenarios_listos.md](derecha/mundo/escenarios_listos.md).

---

## Visión y orden de trabajo

Un avatar 3D paramétrico (cara y cuerpo) dentro de un escenario compuesto, que primero **se maneja a mano**, y más adelante lo controla una IA. Principio rector: **el backend decide *qué* (emoción, pose, habla), el frontend decide *cómo***.

**Orden acordado (2026-12-05, ampliado el 2026-12-07 a siete objetivos: ver «Objetivos y prioridades» más abajo):**
1. **El retablo:** completar el frontend como teatro o plató que un humano maneja a mano, incluso para hacer escenas o películas tipo *machinima* (línea R, abajo). Es lo que se está haciendo.
2. **Después:** despliegue, separar backend y frontend, monetización y, al final, control por IA (líneas D, B, M y F).

| Línea | Qué es | Estado |
|---|---|---|
| **R · Retablo** (frontend) | Avatares, escenario, objetos, cámara, guion, acciones | 🔶 casi todo hecho; ver abajo |
| **I · Interfaz** | Reorganizar las barras: izquierda = personajes, derecha = todo lo demás ([interfaz.md](transversal/interfaz.md)) | ✅ I1–I3 hechas (rama `feature/interfaz`); falta Voz |
| **P · Producción** | Vídeos con varios actores, diálogos con voz y música ([produccion_de_video.md](derecha/produccion/produccion_de_video.md)) | 📝 propuesta |
| **D · Despliegue** | La aplicación en un VPS, biblioteca de la nube ([despliegue.md](transversal/despliegue.md)) | ✅ prueba hecha; producción pendiente |
| **N · Plataforma** | Juego en la nube: mundos propios, mercado con tokens, visitas, ampliación y conflicto ([plataforma.md](transversal/plataforma.md), [economia.md](transversal/economia.md), [conflicto_entre_mundos.md](transversal/conflicto_entre_mundos.md), [modelo_de_datos_en_la_nube.md](transversal/modelo_de_datos_en_la_nube.md)) | 📝 propuesta; después del retablo |
| **X · Física y efectos** | Relieve del suelo (lomas y valles), gravedad vertical y proyectiles (cañón) ([fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md)) | 🔶 gravedad fuera del piso y muerte a −100 hechas (2026-12-08); faltan cañón, relieve y gravedad completa |
| **M · Multijugador** | Sala compartida, un avatar por jugador | 📝 diseño pendiente |
| **L · Idiomas** | Sistema multilingüe nativo: un idioma = un archivo JSON, descubierto solo ([idiomas.md](transversal/idiomas.md)); fases L0–L5 | ✅ L0 y L1 hechas (2026-12-12): motor con claves naturales (el texto español es la clave), `src/locales/{es,en,fr}.json`, toda la aplicación por `t()`; en/fr borradores. Falta la página de inicio, el servidor (L3) y la revisión humana |
| **V · Móvil** | Aplicación móvil propia (la web móvil queda como visor) ([movil.md](transversal/movil.md)) | 📝 propuesta; M0 (medir) primero |
| **B · Backend / control por IA** | FastAPI, WebSocket, Claude con *tool use*, voz; asistente de IA con clave propia ([asistente_ia.md](transversal/asistente_ia.md)) | 📝 pospuesto hasta cerrar el retablo |
| **F · Avatar FLAME** | Cabeza FLAME ajustada a fotos tras el mismo contrato | 📝 plan |

---

## Objetivos y prioridades (acordados 2026-12-07)

Siete objetivos **en orden**: cada uno se apoya en el anterior y se trabaja de uno en uno (se puede adelantar una pieza pequeña de otro si el actual la necesita). Sustituye al orden del 2026-12-05 (retablo → servidor → plataforma → IA), que queda dentro de los objetivos 1–2.

| # | Objetivo | Qué lo cumple | Líneas y piezas |
|---|---|---|---|
| **1** | **Crear historias y grabar vídeos con un avatar** | Un humano maneja a mano un avatar en un escenario, con guion, cámara, voz y música, y exporta el vídeo | **R** (caminar 3–6, E6, G3, combate coreografiado, T5, fondos), **P** (P0–P5: voz, música, texto, exportar), **X** (cañón y efectos; relieve y gravedad como mejora) |
| **2** | **Sistema monojugador: construir mundos y crear coreografías o historias con varios avatares** | Los mundos propios se construyen y se guardan; varios avatares con secuencias, acciones y combate coreografiado en la misma toma | **R** (capas de escena, tablero estándar, acciones de varios avatares en el guion, pivote del giro), **X** (relieve, gravedad), **P** (varios actores), mundos propios (N1 en su versión local) |
| **3** | **Todo corre en la nube, hacia una arquitectura segura de producto** | Cuentas, servidor que valida y guarda, cliente ligero, copias de seguridad, HTTPS | **D1** (dominio, HTTPS, claves SSH, copias), **B0** (puente WebSocket), **N1** (cuentas, mundos en el servidor, [cliente ligero](transversal/modelo_de_datos_en_la_nube.md)), validación en el servidor, libro de series, rendimiento en equipos modestos |
| **4** | **IA integrada** | Un agente que conoce todas las funciones y permite crear por prompts o a mano, con clave propia | **B1**, [asistente_ia.md](transversal/asistente_ia.md) (IA0–IA4), **B2** voz; **B3** y **F** (FLAME) como ampliación. El catálogo de herramientas (IA0) se puede preparar antes, porque es el contrato del guion |
| **5** | **Herramientas para monetizar** (como generador de vídeos y como monojugador) | Planes, pagos, mercado, tokens, límites y ampliación | **N3** mercado y licencias, **N4** ampliación por bloques, [economía](transversal/economia.md) (E0–E3), compra con dinero real, menores y reembolsos, planes del generador de vídeo |
| **6** | **Multijugador cooperativo** | Visitar, construir y defender con otros | **M0–M3**, **N2** (visitas, vídeos compartidos), construcción colaborativa con roles, cooperar en [conflicto_entre_mundos.md](transversal/conflicto_entre_mundos.md) (C3) |
| **7** | **Multijugador hostil** | Atacar, destruir, asedios y defensa | **N5** y [conflicto_entre_mundos.md](transversal/conflicto_entre_mundos.md) (C0–C4): objetos con vida, ruinas, combate con impacto en el servidor, gravedad, asedio asíncrono con repetición |

### Qué toca ahora (objetivo 1, orden dentro de él)
1. **Caminar fases 3–6** con **P0** (movimiento como eventos del guion con destino): sin eso las historias no se cuentan solas.
2. **Cañón y proyectil** ([X](derecha/mundo/fisica_y_efectos.md) §4): primer efecto con tiempo, útil para escenas.
3. **E6** unión piso–fondo y **G3** línea de tiempo visual.
4. **Voz y música** (P1–P2) y exportar el vídeo desde la aplicación (P5).

### Dependencias clave
caminar 3–6 → P0 → historias, IA y vídeo · cañón → gravedad → relieve y combate · **D1 → B0 → N1 → N3 → compra con dinero** · cliente ligero → IA en el servidor · combate + gravedad + objetos con vida → N5.

### Notas
- Cada objetivo debe quedar **usable por sí solo**: el 1 y el 2 se pueden publicar como herramienta antes de tener cuentas.
- La **seguridad** (objetivo 3) se tiene en cuenta desde el principio en los diseños (validación en el servidor, nada de confiar en el cliente), aunque su construcción llegue después.
- La IA (objetivo 4) va tras la nube porque el agente actúa mejor sobre el servidor (cuotas, validación, claves). Una **prueba previa** con clave propia en el navegador es posible y barata si se quiere adelantar.
- Una idea nueva se coloca en el objetivo que le toca por sus dependencias.

---

## Línea R · Retablo (frontend)

### Hecho
- [x] **Cara paramétrica:** 10 formas de cabeza, 7 peinados más peluquería paramétrica, catálogos de nariz, orejas, cejas, ojos, boca, bigote y barba, sexo del rostro, 10 emociones, 6 reacciones, parpadeo, habla, aleatorio (Típico / Variado / Libre).
- [x] **Cuerpo articulado paramétrico** con ropa y sastrería, posturas (tronco, cadera, cabeza, brazos, piernas), velocidad de transición. [cuerpo.md](izquierda/avatar/cuerpo.md)
- [x] **Suelo, sombra y anclaje cinemático** de los pies al suelo y a los objetos. [coordenadas.md](transversal/coordenadas.md)
- [x] **Posturas y secuencias** (con emoción por paso), `.json` v2; golpes de puño, patadas, kata Ananku y salsa como datos.
- [x] **Escenario compuesto** E0–E5 y E7: archivo de escena, luz, piso, objetos, apoyo en objetos, cámara y varios avatares. [entorno.md](derecha/mundo/entorno.md)
- [x] **Fondos:** cielo (degradado, sol, nubes, estrellas, siluetas de horizonte), sala (paredes, zócalo, techo) y fondos de color e imagen.
- [x] **Objetos** O0–O5 (48 tipos: muebles, estructuras, naturaleza, aparatos, animales, vehículos y la isla flotante, un suelo que se mueve solo y lleva al avatar), luz y fuego, agua animada, selección con clic, mover con G y elevar con Z, **piezas** (grupos guardables) y **registro de construcción** (deshacer, rehacer, grabar y reproducir). [objetos.md](derecha/mundo/objetos.md)
- [x] **Varios avatares** A0–A6: reparto de hasta 6 (puede quedar **vacío**, 2026-12-08: paneles con aviso, escena sin avatares guardable), uno seleccionado, secuencia y reacciones por avatar, selección con clic, ocultar. [avatares.md](izquierda/elenco/avatares.md); **tamaño por avatar** (2026-12-12, `size` 0,1–4: cámara, marcha y salto escalados; faltan pruebas sobre barcos/teatro, reparto y guion)
- [x] **Cámara:** encuadres guardados y recorrido. [camara.md](derecha/mundo/camara.md)
- [x] **Guion** G1–G2: eventos con tiempo que dirigen la aplicación, editor por lista, y **vídeo** fotograma a fotograma (`tools/grabar_toma.py`, `tools/spot/`, `tools/grabar_construcciones.py`). [guion.md](derecha/produccion/guion.md)
- [x] **Escenarios listos:** 47 escenas generadas con `tools/escenarios/` (más las bases de «Escena nueva»), y registros de construcción de todas. [escenarios_listos.md](derecha/mundo/escenarios_listos.md)
- [x] **Acciones:** caminar (fases 1–2), correr y saltar, con control por teclado; pestaña Acciones. [acciones.md](derecha/produccion/acciones.md)

### Pendiente del retablo
- [ ] **E6** Unión piso–fondo (`horizon`): hoy el borde difuminado del piso deja ver el color de «más allá del piso» del cielo.
- [x] **Guion con movimiento (P0 parcial, 2026-12-07):** `avatar.walk`, `avatar.gesture` y `avatar.turn` ([guion.md](derecha/produccion/guion.md)); primera historia de 30 s en vídeo («El viajero y el pozo», `tools/historias/`).
- [x] **«Noche de ópera» (2026-12-07):** un teatro con una cantante (`avatar.speak`, nueva acción del guion) y un público variado de 24 estatuas sentadas en sillas, de pie y dos niños; `tools/historias/teatro_canta.py`, `Escena/Historias/teatro_canta.json`.
- [x] **Estatuas (2026-12-07):** un avatar se congela como objeto («Congelar como estatua») y se vuelve a animar («Dar vida»); [objetos.md](derecha/mundo/objetos.md). Medido: 12 avatares completos a 60 fps con gráfica integrada, 24 a ~30 fps; el relleno masivo pediría un modo ligero con instancias (propuesta, sin hacer).
- [x] **Primer bloque de acciones (2026-12-07):** gestos (reverencia, asentir, negar, señalar, saludar), agacharse, sentarse y levantarse, girarse hacia alguien, trotar y sigiloso, y pies adaptados a escaleras; [acciones.md](derecha/produccion/acciones.md). Falta llevarlos al guion (P0) y medir los pies a fondo.
- [ ] **Caminar, fases 3–6:** (ruta de hasta 10 puntos con el ratón **hecha 2026-12-07**; pendiente guardarla y elegir por nombre) giros suaves; adaptación de los pies a terreno, objetos y escaleras; acciones del guion (`avatar.walk`, `avatar.stop`, paso «caminar hasta aquí»); estilos y longitud del paso (`legSwing`). Correr y saltar siguen el mismo motor.
- [ ] **Guion G3:** línea de tiempo visual; grabar desde la propia aplicación; texto y transiciones.
- [ ] **Capas de escena:** separar construcción, ambiente (piso, fondo, luz), reparto y cámaras al guardar y cargar, sin perder los archivos de escena completos; ambiente con transición (día y noche, estaciones). Diseño abierto, ver «Decisiones abiertas».
- [ ] **Combate:** orientarse hacia el rival, ir a un punto, golpe como acción con impacto, reacción al golpe, defensa y guardia en movimiento (9 mecánicas). Diseño en [combate.md](derecha/produccion/combate.md); decidir primero si la pelea es coreografiada o con impacto detectado.
- [ ] **Pivote del giro** del cuerpo (p. ej. sobre un pie).
- [ ] **T5** de los escenarios: las mejoras anotadas en [escenarios_listos.md](derecha/mundo/escenarios_listos.md) §5.
- [ ] **Fondos paramétricos** restantes ([fondos_parametricos.md](derecha/mundo/fondos_parametricos.md)): patrones y flujo 2d (A3.3–A3.5), fondos 3d abstractos (A4), escenas de videojuego por niveles (A5) e integración con el aleatorio (A6). Hecho: infraestructura 2d y tipo `gradient` (A3.1–A3.2), cielo y sala. Parte del papel de A5 lo cubren hoy los objetos y las escenas generadas.
- [ ] Probar los fondos y escenas con las 10 formas de cabeza, pelos oscuros y pieles claras; alojar los HDR en `/public/hdri/` (hoy dependen del CDN de drei).

---

## Línea I · Interfaz (✅ I1–I3 hechas, 2026-12-06)

Diseño en [interfaz.md](transversal/interfaz.md). Regla: **la barra izquierda es para los personajes y la derecha para todo lo demás**. Grupos como rótulos (no un nivel nuevo): Elenco (Avatares), Avatar (Rostro, Cuerpo, Ropa, Emociones, Posturas, Voz) a la izquierda; Mundo (Entorno, Objetos, Cámara) y Producción (Acciones, Secuencias, Guion y, más adelante, Diálogo, Música, Exportar) a la derecha; la línea de tiempo, como panel inferior.
- [x] **I0** Nombres provisionales · [x] **I1** Pestañas movidas entre barras y renombradas (Escena → Entorno) · [x] **I2** Rótulos de grupo (sustituidos por la barra de iconos) · [x] **I4** Barra de iconos a cada lado con cabecera de panel · [x] **I3** «Posición y coordenadas» en una sola sección · [ ] Sección **Voz** (con P1) y nombres definitivos.

---

## Línea P · Producción (📝 propuesta)

Diseño en [produccion_de_video.md](derecha/produccion/produccion_de_video.md). Objetivo: **vídeos con varios avatares, diálogos con voz sintetizada (TTS) y música**, a partir del guion y de la grabación fotograma a fotograma que ya existen. El audio se genera fuera de la aplicación (la grabación usa un reloj falso, así que la voz del navegador no se puede capturar), se mide su duración, se coloca en el guion y se mezcla con `ffmpeg`.
- [ ] **P0** Acciones de movimiento y orientación como eventos del guion, con `target` y por nombre.
- [ ] **P1** Voz por avatar y `avatar.say` con audios generados en `tools/`; boca por duración.
- [ ] **P2** Música y efectos; mezcla al exportar.
- [ ] **P3** Línea de tiempo visual (G3). · [ ] **P4** Libreto, texto y transiciones. · [ ] **P5** Visemes y exportar desde la aplicación.
- Decisiones abiertas: voz local o en la nube; libreto aparte; dónde viven los audios; licencias de voces y música.

---

## Línea D · Despliegue

- [x] **D0 · Prueba en un VPS** (2026-12-06): `deploy/` con nginx en Docker; `preparar.ps1` compila y copia los datos con su `indice.json`; `subir.ps1` sube por SSH con una petición de clave; sin documentación ni vídeos en el paquete; sin dominio ni HTTPS; el puerto va a `127.0.0.1` salvo que se pida público. Verificado en un Docker local con nginx y subido al VPS.
- [x] **Biblioteca de la nube:** «☁ Biblioteca» junto a cada «Cargar» abre los ejemplos de `datos/`; solo lectura.
- [ ] **D1 · Producción:** dominio, HTTPS (proxy inverso), usuario sin privilegios y claves SSH en vez de contraseña, copias de seguridad y registro de la versión desplegada.
- [ ] Rendimiento en equipos sin buena GPU (hoy solo medido con renderizado por software).
- [ ] Biblioteca con escritura: cuentas o salas, subir archivos propios, carpetas por usuario (depende de B0).

---

## Línea N · Plataforma en la nube (📝 propuesta, 2026-12-06)

Visión: la aplicación en la nube como **una especie de juego para hacer vídeos**: cada jugador crea sus mundos (espacio base **40×40 y 100 objetos**, ampliable en **bloques de 20×20** ganados o comprados), crea y vende objetos, avatares y ropas, visita los mundos de otros, gana recompensas y puede cooperar con ellos o atacarlos. Diseño en [plataforma.md](transversal/plataforma.md) (visión, espacios, creaciones comerciables, visitas, fases N0–N5), [economia.md](transversal/economia.md) (**dinero → tokens, nunca al revés**) y [conflicto_entre_mundos.md](transversal/conflicto_entre_mundos.md) (atacar y destruir: hogar seguro, frontera arriesgada, ruinas reparables, asedio asíncrono con repetición). Se construye **después del retablo**, sobre el servidor de B0 y el multijugador de la línea M.
- [ ] **N1** Cuentas y mundos propios en la nube · [ ] **N2** Visitas y vídeos compartidos · [ ] **N3** Mercado con tokens y licencias · [ ] **N4** Ampliación por bloques y recompensas · [ ] **N5** Cooperar, defender y atacar con reglas.
- Decisiones abiertas: modelo de propiedad (licencia, edición limitada o receta), una o dos monedas, qué está en juego en un ataque, ruinas siempre reparables o no, edad mínima y política de contenido, cupo de objetos por bloque.

---

## Línea M · Multijugador (📝 propuesta, [multijugador.md](transversal/multijugador.md))

Primera versión recortada: **un avatar por jugador**, una sala con un escenario compartido, el anfitrión construye y los demás juegan. Se sincronizan las entradas del avatar (`walking`, `gait`, `walkSpeed`, `jump`), su posición y giro, los eventos de emoción y postura, y las operaciones de objetos del registro de construcción. Fuera de la v1: reparto de varios avatares por jugador, secuencias y guion compartidos, combate con impacto, construcción colaborativa.

- [ ] **M0** Observador: una persona edita y las demás ven en directo (valida el protocolo de operaciones).
- [ ] **M1** Un avatar por jugador, con interpolación de la posición.
- [ ] **M2** Construcción colaborativa con roles.
- [ ] **M3** Interacción entre avatares (mirarse, pelea coreografiada).
- Requiere el servidor (B0) y un cliente de red; decisiones abiertas: entrada por enlace o cuenta, si el anfitrión también juega, si la sala se guarda al vaciarse.

---

## Línea B · Backend y control por IA (pospuesto hasta cerrar el retablo)

Diseño en [arquitectura.md](transversal/arquitectura.md) y [b0_puente_ws.md](transversal/b0_puente_ws.md). Nada de esto existe todavía.

- [ ] **B0 · Puente WebSocket** (requiere Python 3.10+, que ya se usa en `tools/`): `contracts/events.schema.json`, `server/` con `/ws/{session}`, `src/useAvatarSocket.js`, arbitraje manual/IA.
- [ ] **B1 · Orquestador con Claude:** herramientas `express`, `set_pose`, `react`, `look_at`; validación de rangos; límites de uso. Requiere clave de API de Anthropic. El contrato de eventos ya existe en parte: es el [guion](derecha/produccion/guion.md).
- [ ] **B2 · Voz** (TTS y visemes).
- [ ] **B3 · Fábrica de avatares como servicio** (depende de B1 y F1).

---

## Línea F · Avatar FLAME

Plan en [proyecto_flame.md](transversal/proyecto_flame.md). **F2 requiere el contrato de manifiesto definido en B0.** Antes de empezar: aceptar las licencias de FLAME (investigación no comercial) y disponer de una GPU CUDA.

- [ ] **F0** Entorno de la fábrica + ajustadores con una foto de prueba (anotar VRAM) · [ ] **F1** Ajuste con 3 fotos y validación · [ ] **F2** Bundle (`glb` + `manifest.json`) cargado desde el backend · [ ] **F3** Base semántica (15 parámetros ↔ ψ) · [ ] **F4** Textura, boca, ojos y pelo; FLAME sustituye al prototipo · [ ] **F5** (opcional) Captura en vivo con MediaPipe.
- Hecho aparte: frontend **`face3d`** con la cabeza ajustada a fotos reales (tríptico frente, perfil y 3/4), anterior a este prototipo.

---

## Decisiones abiertas

| # | Decisión | Opciones | Cuándo hace falta |
|---|---|---|---|
| 1 | Dónde vive el backend | `server/` en este repo (propuesto) / repo aparte | Antes de B0 |
| 2 | Clave de API de Anthropic y presupuesto | — | Antes de B1 |
| 3 | Proveedor de TTS | por decidir | Antes de B2 |
| 4 | GPU disponible para la fábrica | local / alquilada | Antes de F0 |
| 5 | Uso comercial o no (licencia FLAME) | FLAME 2023 vs 2023 Open (CC-BY-4.0) | Antes de publicar un bundle |
| 6 | Cámaras: con la construcción o separadas | A: dentro de la capa de construcción / B: capa propia | Al hacer las capas de escena |
| 7 | Capas de escena y «tablero estándar» (mismo tamaño de escenario para todas, para encadenar escenas) | ver [entorno.md](derecha/mundo/entorno.md) | Al hacer las capas |
| 8 | Combate: coreografiado o con impacto detectado | — | Antes de la mecánica de golpes |
| 9 | Multijugador: tiempo real o solo escenas compartidas; acceso por enlace o cuenta | — | Antes de M0 |
| 10 | Dominio y HTTPS | cuando se salga de la prueba | Antes de D1 |
| 11 | Interfaz: Acciones a la izquierda o a la derecha; nombres Entorno / Mundo / Elenco | [interfaz.md](transversal/interfaz.md) §5 y §8 | Antes de I1 |
| 13 | Plataforma: propiedad de las creaciones; una o dos monedas; qué se arriesga en un ataque; ruinas reparables; edad mínima | [economia.md](transversal/economia.md) §4 y [conflicto_entre_mundos.md](transversal/conflicto_entre_mundos.md) §7 | Antes de N3 |
| 12 | Producción: voz local o en la nube; libreto aparte; dónde viven los audios; idiomas | [produccion_de_video.md](derecha/produccion/produccion_de_video.md) §6 | Antes de P1 |

**Resueltas:** economía de un solo sentido: dinero real → tokens, **los tokens no se cambian por dinero** (2026-12-06) · fondos estáticos/animados y 2D/3D (interruptor `animate`, 3 niveles de detalle) · estructura de git (el repositorio es `face3d_shapes_v01`; la carpeta superior no es un repositorio) · orden de trabajo (retablo primero, 2026-12-05) · despliegue de prueba sin dominio (2026-12-06).

---

## Riesgos principales

- **FLAME con fotos generadas por IA:** geometría incoherente entre vistas; el ajuste multi-vista puede no converger (PROYECTO_FLAME §10).
- **Licencias:** servir `avatar.glb` públicamente es distribuir una malla derivada de FLAME.
- **Coste y seguridad de B1:** la clave solo vive en el servidor, el WebSocket exige token y hay límites de uso.
- **Despliegue sin HTTPS y como root con contraseña:** aceptable para una prueba, no para producción (D1).
- **Rendimiento:** sombras, hasta 8 luces de objeto, 6 avatares y 100 objetos; sin medir en equipos modestos.
- **Pruebas:** no hay pruebas automáticas; los criterios son visuales (capturas con Playwright). Valorar tests para el contrato de eventos y el motor de marcha.
- **Combate y multijugador:** la detección de impactos y la latencia condicionan el diseño; decidirlo antes de implementar.

---

## Registro de cambios

| Fecha | Cambio |
|---|---|
| 2026-11-28 | Documentación sincronizada con el código; creación del roadmap; A1 (`SceneBackground.jsx`); A3.1 y A3.2 (fondos 2d, `gradient`) |
| 2026-12-05 | Escenario compuesto (E0–E5, E7), objetos (O0–O5, luz, fuego, agua, vehículos), varios avatares, cámara, guion y vídeo, escenarios listos; orden de trabajo acordado (retablo primero) |
| 2026-12-06 | Diseño documentado: interfaz por personajes / resto ([interfaz.md](transversal/interfaz.md)), producción de vídeo con voz y música ([produccion_de_video.md](derecha/produccion/produccion_de_video.md)), multijugador, combate y despliegue; índice de documentos |
| 2026-12-06 | Diseño de la **plataforma en la nube** (mundos propios, mercado, visitas, ampliación por bloques de 20×20), de la **economía de un solo sentido** y del **conflicto entre mundos** (atacar, destruir, defender y cooperar) |
| 2026-12-06 | **Documentación organizada como el menú** (`izquierda/`, `derecha/`, `transversal/`, `historico/`); specs nuevas de Rostro, Ropa, Emociones, Posturas, Secuencias, Archivo y formatos, y Lienzo y teclado; `docs/FEATURES.md` y `tools/docs/comprobar_docs.py` (trazabilidad: cada pestaña, sección y módulo documentado) |
| 2026-12-07 | **Siete objetivos ordenados** (historias y vídeo, monojugador, nube segura, IA, monetización, cooperativo, hostil) con sus líneas y dependencias (sección «Objetivos y prioridades»); ideas nuevas anotadas: modelo de datos en la nube, física y efectos (cañón, relieve, gravedad) y asistente de IA con clave propia; cámara 5°–90° y zoom hasta 200 |
| 2026-12-08 | **Islas del vacío, captura y arsenal local**: `wildIslands.js` (aparición por semilla y reloj, 15 % alcanzables), captura con C mantenida (`CaptureController`, `Stage.jsx`), sección «Arsenal» en Objetos, casilla y semilla en Entorno (`wild` en el archivo de escena). Pendiente: objetos flotantes dirigibles, venta, coste de revivir, cadencia, arsenal en la nube. | 
| 2026-12-09 | **Gravedad de los objetos**: lo que pierde su apoyo (isla que se va o se captura, objeto de debajo borrado) cae al siguiente apoyo o al vacío; `gravity.js`, `fallStore.js`, `below` en `supports.js`, `GravityController`. Spec en `objetos.md`. | 
| 2026-12-10 | **Inventario del jugador en el servidor** (primera pieza de la nube): `backend/servidor.py` (FastAPI; una carpeta por jugador, escritura atómica, `creator` y `owner` que fija el servidor), `state/useInventory.js` (carga y guardado automáticos, unión sin pisar al reconectar), nginx y Docker. Spec: `docs/transversal/inventario.md`. Falta: cuentas y sesión, transacciones, cartera. | 
| 2026-12-10 | **Página de inicio**: `Root.jsx` + `home/Home.jsx` (escaparate con seis escenas, avatares que pasean y cámara en órbita sobre `Stage.jsx`), `i18n.js` (ES/EN/FR, solo esta página), formularios de entrar y crear cuenta (`state/account.js`), modo administrador abierto por `AVATAR3D_ADMIN=1` (`/api/salud` lo informa; `iniciar.bat` lo pone, el VPS no). Spec: [pagina_de_inicio.md](transversal/pagina_de_inicio.md). **Falta A0–A4**: cuentas, sesión por cookie, inventario por sesión, HTTPS. |
| 2026-12-11 | **Bailes en «Tus coreografías»**: tras la kata, el YMCA a coro, tres pasos virales a la vez y un disco en canon sobre el escenario del concierto; las coreografías se encadenan solas. |
| 2026-12-11 | **Tarjeta «Tus acciones»** en la página de inicio (entre «Tus posturas» y «Tus coreografías»): el avatar hace 15 acciones, unas calculadas (marcha, salto, giro, ruta) y otras hechas con posturas (gestos, patada, golpe). Con ocho tarjetas la fila muestra solo el título. |
| 2026-12-11 | **Tarjeta «Tus posturas»** en la página de inicio (antes de «Tus coreografías»): un avatar toma 38 posturas hechas con el rótulo de sus ángulos principales; `src/home/posturas.js`. **Siete bailes más** (Disco, Sprinkler, Robot, Pollito, Caballo, Charleston, Zombi): 66 posturas y 11 secuencias. |
| 2026-12-11 | **Pasos de baile como posturas**: Floss, Dab, Running man y YMCA (24 posturas y 4 secuencias en `Postura y posicion/Bailes/`, generadas con `tools/bailes/bailes.py` y revisadas con `vista_previa.py`). Spec: [posturas.md](izquierda/avatar/posturas.md) «Pasos de baile». Falta: más bailes, reproducirlos en la aplicación con la transición real y enseñarlos en la página de inicio (tarjeta «Tus posturas»). |
| 2026-12-11 | **Tarjeta «Tus coreografías»** en la página de inicio, antes de «Tus historias»: cuatro avatares hacen a la vez la kata Ananku (28 pasos) en el dojo, con la cámara saltando entre sus cuatro encuadres; `src/home/kata.json` (ligera, de `Escena/escena4_kata.json`) generada con `tools/home/kata_para_inicio.py`. La salsa queda para después (solo hay datos). Spec: [pagina_de_inicio.md](transversal/pagina_de_inicio.md). |
| 2026-12-11 | **Cuentas de jugador (A0 + A2)**: `backend/servidor.py` (SQLite `cuentas.db`, scrypt, sesión por cookie HttpOnly, `/api/cuentas/registro\|entrar\|salir\|yo`, límites de ritmo, carpeta `jugadores/<codigo>/`), `state/account.js` (`whoami`, `logout`), `Root.jsx` (recupera la sesión al abrir) y botón «Salir» en el lienzo; nginx y compose pasan la IP y el protocolo. Probado con `TestClient` y Playwright. **A1 (mismo día):** el inventario pasa a `/api/yo/inventario` (jugador = cookie; sin sesión 401, salvo administrador → `local`), y la copia del navegador es una por jugador. Faltan A3 y A4 |
| 2026-12-11 | **Robustez de la página de inicio**: pantalla de carga, fondo fijo si no hay WebGL o falla el 3D (`hasWebGL`, `SafeBackdrop`), título, descripción, icono y etiquetas `og:` en `index.html`. Sin `og:image` hasta tener dominio |
| 2026-12-11 | **A4: despliegue con HTTPS**: Caddy opcional (perfil `https`, `Caddyfile`), nginx con IP/protocolo reales solo de proxies internos y cabeceras de seguridad, `subir.ps1` con dominio, dueño de `datos_jugadores`. Probado en Docker local (incl. HTTPS con `localhost`); falta el VPS real. Dominio elegido: `oriontales.com` (dominio principal; `Caddyfile.apex` redirige www), con `og:image` y dirección canónica |
| 2026-12-11 | **Diseño: montaje sin gravedad, formas curvas y piezas de ejemplo** ([formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md)): interruptor de gravedad de objetos y marca «Fijo»; tipos Torno, Casco, Tubo, deformadores y Redondeado (categoría «Curvas»); sin booleanas ni inclinación del objeto entero; seis piezas de ejemplo (iglesia, templo, galeón, cohete, biplano, abstracto); tarjeta «Tus objetos» en la página de inicio. Fases F0–F6. **F0 hecha** (casilla «Gravedad de los objetos», marca «Fijo», `objGravity` en la escena, aviso al reactivar) y **F1 hecha** (tipo Torno con siete perfiles y eje, `objectTypes/curved.js`) y **F2 hecha** (tipo Casco, `hullGeometry.js`: estanco y con apoyo en cubierta) y **F3 hecha** (Tubo, Forma redondeada y deformadores del Bloque, `shapeGeometry.js`) y **F4 hecha** (piezas galeón, cohete, biplano y constelación con sus registros, templo renombrado; arreglado el `uv` que faltaba en las mallas curvas); y **F5 hecha** (tarjeta «Tus objetos» en la página de inicio, `home/showcase.js`); F6 pendiente. |
| 2026-12-12 | **C0: PostgreSQL** (cuentas, sesiones, límites de ritmo y objetos en la base; `backend/bd.py`, migraciones, `probar.py`, contenedor `avatar3d-db` en el compose, `deploy/copia.ps1`). Diseño de correo + Google + recuperar clave (C1–C5) y análisis carpetas/base de datos en `docs/transversal/cuentas_y_datos.md`. Decisiones: PostgreSQL, buzón de Hostinger para el correo, correo verificado solo para acuñar y comerciar. |
| 2026-12-12 | **AD4: publicar desde la aplicación de administración** (pestaña «Publicar»: versión local frente a servidor, lanza `publicar.ps1` con la salida en pantalla, auditoría; `admin/servidor.py`). |
| 2026-12-12 | **C2–C5**: recuperar contraseña (`olvide`/`restablecer`), entrar con Google (falta crear el Client ID), mundos y archivos en la cuenta (`mundos.py`, migración 005, «Mis mundos»), aceptar condiciones (migración 006), cambiar contraseña y correo, descargar mis datos, borrar la cuenta, páginas legales en borrador y CSP en nginx. Pruebas `backend/probar_cuentas2.py` y recorrido Playwright. Falta publicar (aplica las migraciones 004–006) y revisar los textos legales. |
| 2026-12-12 | **Correo confirmado para entrar** (pantalla «Confirma tu correo», `home/ConfirmGate.jsx`; el correo mal escrito se corrige mientras no esté confirmado), **rueda de Ajustes** en la barra izquierda (Cuenta y Acerca de, con versión y commit: `vite.config.js` → `buildInfo.js`; `/api/salud` devuelve la versión del servidor; `deploy/version.ps1`), **SQLite eliminado** (se descartan `importar.py` y las cuentas de prueba) y **aplicación de administración local** `admin/` (AD0–AD3: cuentas con suspender, reactivar, cerrar sesiones, confirmar correo y borrar en dos pasos; objetos de un jugador; sistema con prueba del correo y copias; auditoría en la base —migración 004, pendiente de publicar— y estadísticas; túnel SSH, nunca se sube al servidor; [administracion.md](transversal/administracion.md)). `deploy/subir.ps1` ahora usa `--build` (antes reutilizaba la imagen vieja) y `publicar.ps1` comprueba la versión. |
| 2026-12-12 | **C1: registro con correo** (obligatorio), verificación por enlace de un solo uso, entrada por nombre o correo, aviso en la aplicación (`ui/EmailBanner.jsx`), `backend/correo.py` (SMTP o registro del servidor), `smtp.env` y `AVATAR3D_URL` en el despliegue. Tras la primera publicación en oriontales.com: arreglos de `nginx.conf` (cookie `Secure` tras Caddy) y de `publicar.ps1` (JSON a `curl`, puerto 80, reintentos). Falta: el envío real (datos del buzón de Hostinger), C2 recuperar clave, C3 Google. |
| 2026-12-08 | **Piso con cuerpo de isla**: borde «Isla (con roca)» en el piso (`SceneBackground.jsx` `IslandBody`, parámetros `rock`, `depth`, `thick` en `floors.js`); la bruma sigue siendo el borde difuminado. | 
| 2026-12-08 | **Isla flotante** (primer objeto que se mueve solo: trayectoria por semilla, soporte móvil, el avatar viaja encima; `sceneClock.js`, `objectTypes/floating.js`); ideas de producto anotadas: archipiélago, captura, arsenal, venta y pago por revivir ([fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md) §7) |
| 2026-12-08 | **Escena sin avatares** (el reparto puede quedar vacío) y **gravedad fuera del piso con muerte a −100** (`gravity`, `dead`, «☠ Revivir», `avatar.die` y `avatar.revive` en el guion); primera parte de la línea X ([fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md) §3) |
| 2026-12-06 | Registro de construcción (deshacer, rehacer, grabar); caminar, correr y saltar con teclado; pestaña Acciones; escenas del campamento romano y la escalera en espiral; despliegue de prueba y biblioteca de la nube; **roadmap y README reescritos para reflejar el estado real** |
| 2026-12-12 | **Decisión: hace falta una aplicación móvil** ([movil.md](transversal/movil.md)): la interfaz actual depende de teclado y ratón (G, Z, C, W/A/D, Ctrl+Z) y la web móvil será solo visor; fases M0 (medir en móvil real) a M4. Solo la página de inicio está comprobada en móvil. |
| 2026-12-12 | **Especificación de identidad visual** ([identidad_visual.md](transversal/identidad_visual.md)): noche azulada con luz cálida y cristal, tomada de la página de inicio; colores, tipografía, formas, movimiento, estados y accesibilidad con contrastes medidos; plan de migración de la aplicación (§9). Sin código cambiado. |
| 2026-12-12 | **Identidad visual aplicada a la aplicación**: `src/tokens.css` + `styles.css` migrado (acento coral, paneles oscuros azulados, chips en píldora con degradado, foco amarillo, estados unificados). Pendiente: que la página de inicio use los tokens y revisar el resto de pestañas. |
| 2026-12-12 | **Escenas: nada fuera del piso**: 18 escenas tenían objetos con el centro fuera del piso (caían al vacío). `lib.ajustar_al_piso` agranda el piso (máx. 40) o comprime la corona exterior; `comprobar.py` lo vigila; `vista_previa.py` y `grabar_toma.py` entran ya en modo administrador. Spec: [escenarios_listos.md](derecha/mundo/escenarios_listos.md). |
| 2026-12-12 | **Especificación de idiomas** ([idiomas.md](transversal/idiomas.md)): sistema multilingüe nativo (archivos `src/locales/<código>.json`, claves con prefijos, plurales y marcadores, descubrimiento automático, respaldo en cadena, errores del servidor como códigos, correos y legal por idioma, herramientas `tools/idiomas/`); fases L0–L5. Hoy solo la página de inicio está traducida. |
| 2026-12-12 | **Textos legales en tres idiomas**: condiciones y privacidad en es, en y fr (`deploy/legal/<código>/`, publicados en `/legal/<código>/`; nginx cae en español y redirige las direcciones antiguas); enlaces por idioma con `legalUrl`. Borradores pendientes de revisión humana; en/fr dicen que prevalece la versión española. |
| 2026-12-12 | **Aplicación multilingüe (L0 y L1)**: `i18n.js` con claves naturales (gettext: la clave es el texto español; `t`, `tn`, `N_`, `fmt`, seudo-idioma `xx`), `src/locales/{es,en,fr}.json` (~1270 textos; en/fr borradores), todos los `.jsx` fuera de la página de inicio pasados por `t()` con `tools/idiomas/` (extraer, registro, ámbito, auditar, aplicar); un idioma nuevo = un `.json` en `src/locales/`; selector en Ajustes → Idioma. Las herramientas Playwright abren con `locale='es-ES'`. |
| 2026-12-12 | **Especificación del mercado** ([mercado.md](transversal/mercado.md)): catálogo de modelos en el servidor (avatares, vestuario, piezas, escenas), ejemplares impresos con número de serie y traspaso, uso ilimitado con un ejemplar, composiciones que nombran sus dependencias (paquete atómico, marcadores si falta una), igual en local y servidor; etapas M0–M5. Sin construir. |
| 2026-12-12 | **Mercado M0** (servidor): migración 007 (`modelos`, `modelo_requiere`, `ejemplares`, `traspasos`, `cuentas.papel`), `backend/mercado.py` (catálogo público, ficha con dependencias, obtener atómico e idempotente, colección propia, contenido solo con ejemplar), `backend/catalogo.py` (importador de `catalogo/` y papel de administrador), 75 modelos de ejemplo copiados con `tools/mercado/migrar_carpetas.py` y `backend/probar_mercado.py`. Falta migrar las islas del arsenal, la interfaz (M1) y subir el catálogo al VPS. |
| 2026-12-12 | **Mercado M1** (interfaz): pestaña **Mercado** (catálogo por tipos, búsqueda, «Obtener», dependencias que incluye) y «☁ Mi colección» en vez de «☁ Biblioteca» para avatar, ropa, piezas y escenas; el despliegue deja de subir esos archivos (el catálogo va en la imagen del servidor y `subir.ps1` lo importa). Pruebas `tools/mercado/probar_interfaz.py`. Falta: marcadores (M2). |
| 2026-12-12 | **Mercado M1b** (recinto cerrado): `POST /api/yo/guardar` y `DELETE /api/yo/coleccion/{id}`; todos los «Guardar» van a la cuenta y los «Cargar» desaparecen (solo «☁ Mi colección», que sirve ahora todos los tipos); posturas, secuencias y registros entran al catálogo (207 modelos más) y se retiran `library.js`, `datos/` y su índice del despliegue. Falta: «descargar mis datos» por correo, retirar el modo administrador sin cuenta, islas del arsenal. |
| 2026-12-12 | **Bajar lo de la nube** (AD5): pestaña «Creaciones» de la administración y `python -m backend.catalogo exportar`: lo que se crea en la nube se escribe en `catalogo/` como `.json` + ficha con el mismo código (copia en archivos y paso al catálogo oficial). |
| 2026-12-12 | **Sección «Idioma» en Ajustes** (Español / English / Français, al momento y recordado en el navegador); por ahora cambia solo la página de inicio y los enlaces legales. |
