# Roadmap · Face3D

Documento vivo: **única fuente de verdad sobre qué está hecho y qué toca ahora**. Se actualiza al cerrar cada tarea (marcar `[x]`, anotar fecha y commit). Si algo de aquí contradice el código, el roadmap está mal: corregirlo en el mismo momento.

Última revisión: 2026-12-06 (rama `feature/cuerpo`, commit `bedc5d6`).

Leyenda: `[x]` hecho · `[ ]` pendiente · 🔶 en curso · ⏸ bloqueado · 📝 solo diseño o spec

Índice de documentos: [README.md](README.md). Documentos relacionados: [ARQUITECTURA.md](ARQUITECTURA.md) (backend, contratos) · [PROYECTO_FLAME.md](PROYECTO_FLAME.md) (fábrica de avatares) · [COORDENADAS.md](COORDENADAS.md) · [TIPOS_DE_CABEZA.md](TIPOS_DE_CABEZA.md) · [ROADMAP_ESCENARIOS.md](ROADMAP_ESCENARIOS.md) · specs en [specs/](specs/).

---

## Visión y orden de trabajo

Un avatar 3D paramétrico (cara y cuerpo) dentro de un escenario compuesto, que primero **se maneja a mano**, y más adelante lo controla una IA. Principio rector: **el backend decide *qué* (emoción, pose, habla), el frontend decide *cómo***.

**Orden acordado (2026-12-05):**
1. **El retablo:** completar el frontend como teatro o plató que un humano maneja a mano, incluso para hacer escenas o películas tipo *machinima* (línea R, abajo). Es lo que se está haciendo.
2. **Después:** despliegue, separar backend y frontend, monetización y, al final, control por IA (líneas D, B, M y F).

| Línea | Qué es | Estado |
|---|---|---|
| **R · Retablo** (frontend) | Avatares, escenario, objetos, cámara, guion, acciones | 🔶 casi todo hecho; ver abajo |
| **I · Interfaz** | Reorganizar las barras: izquierda = personajes, derecha = todo lo demás ([INTERFAZ.md](specs/INTERFAZ.md)) | ✅ I1–I3 hechas (rama `feature/interfaz`); falta Voz |
| **P · Producción** | Vídeos con varios actores, diálogos con voz y música ([PRODUCCION.md](specs/PRODUCCION.md)) | 📝 propuesta |
| **D · Despliegue** | La aplicación en un VPS, biblioteca de la nube ([DESPLIEGUE.md](specs/DESPLIEGUE.md)) | ✅ prueba hecha; producción pendiente |
| **M · Multijugador** | Sala compartida, un avatar por jugador | 📝 diseño pendiente |
| **B · Backend / control por IA** | FastAPI, WebSocket, Claude con *tool use*, voz | 📝 pospuesto hasta cerrar el retablo |
| **F · Avatar FLAME** | Cabeza FLAME ajustada a fotos tras el mismo contrato | 📝 plan |

---

## Línea R · Retablo (frontend)

### Hecho
- [x] **Cara paramétrica:** 10 formas de cabeza, 7 peinados más peluquería paramétrica, catálogos de nariz, orejas, cejas, ojos, boca, bigote y barba, sexo del rostro, 10 emociones, 6 reacciones, parpadeo, habla, aleatorio (Típico / Variado / Libre).
- [x] **Cuerpo articulado paramétrico** con ropa y sastrería, posturas (tronco, cadera, cabeza, brazos, piernas), velocidad de transición. [CUERPO_PARAMETRICO.md](specs/CUERPO_PARAMETRICO.md)
- [x] **Suelo, sombra y anclaje cinemático** de los pies al suelo y a los objetos. [COORDENADAS.md](COORDENADAS.md)
- [x] **Posturas y secuencias** (con emoción por paso), `.json` v2; golpes de puño, patadas, kata Ananku y salsa como datos.
- [x] **Escenario compuesto** E0–E5 y E7: archivo de escena, luz, piso, objetos, apoyo en objetos, cámara y varios avatares. [ESCENARIO.md](specs/ESCENARIO.md)
- [x] **Fondos:** cielo (degradado, sol, nubes, estrellas, siluetas de horizonte), sala (paredes, zócalo, techo) y fondos de color e imagen.
- [x] **Objetos** O0–O5 (43 tipos: muebles, estructuras, naturaleza, aparatos, animales y vehículos), luz y fuego, agua animada, selección con clic, mover con G y elevar con Z, **piezas** (grupos guardables) y **registro de construcción** (deshacer, rehacer, grabar y reproducir). [OBJETOS.md](specs/OBJETOS.md)
- [x] **Varios avatares** A0–A6: reparto de hasta 6, uno seleccionado, secuencia y reacciones por avatar, selección con clic, ocultar. [AVATARES.md](specs/AVATARES.md)
- [x] **Cámara:** encuadres guardados y recorrido. [CAMARAS.md](specs/CAMARAS.md)
- [x] **Guion** G1–G2: eventos con tiempo que dirigen la aplicación, editor por lista, y **vídeo** fotograma a fotograma (`tools/grabar_toma.py`, `tools/spot/`, `tools/grabar_construcciones.py`). [GUION.md](specs/GUION.md)
- [x] **Escenarios listos:** 47 escenas generadas con `tools/escenarios/` (más las bases de «Escena nueva»), y registros de construcción de todas. [ROADMAP_ESCENARIOS.md](ROADMAP_ESCENARIOS.md)
- [x] **Acciones:** caminar (fases 1–2), correr y saltar, con control por teclado; pestaña Acciones. [CAMINAR.md](specs/CAMINAR.md)

### Pendiente del retablo
- [ ] **E6** Unión piso–fondo (`horizon`): hoy el borde difuminado del piso deja ver el color de «más allá del piso» del cielo.
- [ ] **Caminar, fases 3–6:** destino (x, y) y giros suaves; adaptación de los pies a terreno, objetos y escaleras; acciones del guion (`avatar.walk`, `avatar.stop`, paso «caminar hasta aquí»); estilos y longitud del paso (`legSwing`). Correr y saltar siguen el mismo motor.
- [ ] **Guion G3:** línea de tiempo visual; grabar desde la propia aplicación; texto y transiciones.
- [ ] **Capas de escena:** separar construcción, ambiente (piso, fondo, luz), reparto y cámaras al guardar y cargar, sin perder los archivos de escena completos; ambiente con transición (día y noche, estaciones). Diseño abierto, ver «Decisiones abiertas».
- [ ] **Combate:** orientarse hacia el rival, ir a un punto, golpe como acción con impacto, reacción al golpe, defensa y guardia en movimiento (9 mecánicas). Diseño en [COMBATE.md](specs/COMBATE.md); decidir primero si la pelea es coreografiada o con impacto detectado.
- [ ] **Pivote del giro** del cuerpo (p. ej. sobre un pie).
- [ ] **T5** de los escenarios: las mejoras anotadas en [ROADMAP_ESCENARIOS.md](ROADMAP_ESCENARIOS.md) §5.
- [ ] **Fondos paramétricos** restantes ([FONDOS_PARAMETRICOS.md](specs/FONDOS_PARAMETRICOS.md)): patrones y flujo 2d (A3.3–A3.5), fondos 3d abstractos (A4), escenas de videojuego por niveles (A5) e integración con el aleatorio (A6). Hecho: infraestructura 2d y tipo `gradient` (A3.1–A3.2), cielo y sala. Parte del papel de A5 lo cubren hoy los objetos y las escenas generadas.
- [ ] Probar los fondos y escenas con las 10 formas de cabeza, pelos oscuros y pieles claras; alojar los HDR en `/public/hdri/` (hoy dependen del CDN de drei).

---

## Línea I · Interfaz (✅ I1–I3 hechas, 2026-12-06)

Diseño en [INTERFAZ.md](specs/INTERFAZ.md). Regla: **la barra izquierda es para los personajes y la derecha para todo lo demás**. Grupos como rótulos (no un nivel nuevo): Elenco (Avatares), Avatar (Rostro, Cuerpo, Ropa, Emociones, Posturas, Voz) a la izquierda; Mundo (Entorno, Objetos, Cámara) y Producción (Acciones, Secuencias, Guion y, más adelante, Diálogo, Música, Exportar) a la derecha; la línea de tiempo, como panel inferior.
- [x] **I0** Nombres provisionales · [x] **I1** Pestañas movidas entre barras y renombradas (Escena → Entorno) · [x] **I2** Rótulos de grupo (sustituidos por la barra de iconos) · [x] **I4** Barra de iconos a cada lado con cabecera de panel · [x] **I3** «Posición y coordenadas» en una sola sección · [ ] Sección **Voz** (con P1) y nombres definitivos.

---

## Línea P · Producción (📝 propuesta)

Diseño en [PRODUCCION.md](specs/PRODUCCION.md). Objetivo: **vídeos con varios avatares, diálogos con voz sintetizada (TTS) y música**, a partir del guion y de la grabación fotograma a fotograma que ya existen. El audio se genera fuera de la aplicación (la grabación usa un reloj falso, así que la voz del navegador no se puede capturar), se mide su duración, se coloca en el guion y se mezcla con `ffmpeg`.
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

## Línea M · Multijugador (📝 propuesta, [MULTIJUGADOR.md](specs/MULTIJUGADOR.md))

Primera versión recortada: **un avatar por jugador**, una sala con un escenario compartido, el anfitrión construye y los demás juegan. Se sincronizan las entradas del avatar (`walking`, `gait`, `walkSpeed`, `jump`), su posición y giro, los eventos de emoción y postura, y las operaciones de objetos del registro de construcción. Fuera de la v1: reparto de varios avatares por jugador, secuencias y guion compartidos, combate con impacto, construcción colaborativa.

- [ ] **M0** Observador: una persona edita y las demás ven en directo (valida el protocolo de operaciones).
- [ ] **M1** Un avatar por jugador, con interpolación de la posición.
- [ ] **M2** Construcción colaborativa con roles.
- [ ] **M3** Interacción entre avatares (mirarse, pelea coreografiada).
- Requiere el servidor (B0) y un cliente de red; decisiones abiertas: entrada por enlace o cuenta, si el anfitrión también juega, si la sala se guarda al vaciarse.

---

## Línea B · Backend y control por IA (pospuesto hasta cerrar el retablo)

Diseño en [ARQUITECTURA.md](ARQUITECTURA.md) y [B0_PUENTE_WS.md](specs/B0_PUENTE_WS.md). Nada de esto existe todavía.

- [ ] **B0 · Puente WebSocket** (requiere Python 3.10+, que ya se usa en `tools/`): `contracts/events.schema.json`, `server/` con `/ws/{session}`, `src/useAvatarSocket.js`, arbitraje manual/IA.
- [ ] **B1 · Orquestador con Claude:** herramientas `express`, `set_pose`, `react`, `look_at`; validación de rangos; límites de uso. Requiere clave de API de Anthropic. El contrato de eventos ya existe en parte: es el [guion](specs/GUION.md).
- [ ] **B2 · Voz** (TTS y visemes).
- [ ] **B3 · Fábrica de avatares como servicio** (depende de B1 y F1).

---

## Línea F · Avatar FLAME

Plan en [PROYECTO_FLAME.md](PROYECTO_FLAME.md). **F2 requiere el contrato de manifiesto definido en B0.** Antes de empezar: aceptar las licencias de FLAME (investigación no comercial) y disponer de una GPU CUDA.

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
| 7 | Capas de escena y «tablero estándar» (mismo tamaño de escenario para todas, para encadenar escenas) | ver [ESCENARIO.md](specs/ESCENARIO.md) | Al hacer las capas |
| 8 | Combate: coreografiado o con impacto detectado | — | Antes de la mecánica de golpes |
| 9 | Multijugador: tiempo real o solo escenas compartidas; acceso por enlace o cuenta | — | Antes de M0 |
| 10 | Dominio y HTTPS | cuando se salga de la prueba | Antes de D1 |
| 11 | Interfaz: Acciones a la izquierda o a la derecha; nombres Entorno / Mundo / Elenco | [INTERFAZ.md](specs/INTERFAZ.md) §5 y §8 | Antes de I1 |
| 12 | Producción: voz local o en la nube; libreto aparte; dónde viven los audios; idiomas | [PRODUCCION.md](specs/PRODUCCION.md) §6 | Antes de P1 |

**Resueltas:** fondos estáticos/animados y 2D/3D (interruptor `animate`, 3 niveles de detalle) · estructura de git (el repositorio es `face3d_shapes_v01`; la carpeta superior no es un repositorio) · orden de trabajo (retablo primero, 2026-12-05) · despliegue de prueba sin dominio (2026-12-06).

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
| 2026-12-06 | Diseño documentado: interfaz por personajes / resto ([INTERFAZ.md](specs/INTERFAZ.md)), producción de vídeo con voz y música ([PRODUCCION.md](specs/PRODUCCION.md)), multijugador, combate y despliegue; índice de documentos |
| 2026-12-06 | Registro de construcción (deshacer, rehacer, grabar); caminar, correr y saltar con teclado; pestaña Acciones; escenas del campamento romano y la escalera en espiral; despliegue de prueba y biblioteca de la nube; **roadmap y README reescritos para reflejar el estado real** |
