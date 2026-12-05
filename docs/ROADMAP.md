# Roadmap · Face3D

Documento vivo: **única fuente de verdad sobre qué está hecho y qué toca ahora**. Se actualiza al cerrar cada tarea (marcar `[x]`, anotar fecha y commit).

Última revisión: 2026-11-28 (commit `066d8e5` en `origin/main`)

Leyenda: `[x]` hecho · `[ ]` pendiente · 🔶 en curso · ⏸ bloqueado

Documentos relacionados: [ARQUITECTURA.md](ARQUITECTURA.md) (backend, contratos) · [PROYECTO_FLAME.md](PROYECTO_FLAME.md) (fábrica de avatares) · [TIPOS_DE_CABEZA.md](TIPOS_DE_CABEZA.md) · specs en [specs/](specs/).

---

## Visión

Avatar 3D paramétrico cuya expresión controla una IA. Principio rector: **el backend decide *qué* expresar, el frontend decide *cómo***. Se avanza en tres líneas que se pueden llevar en paralelo:

| Línea | Qué es | Fases |
|---|---|---|
| **A · Frontend / aspecto** | Prototipo paramétrico (cabeza, rasgos, cuerpo, escenario y fondos paramétricos) | A0–A6 |
| **B · Backend / control por IA** | FastAPI, WebSocket, Claude con *tool use*, voz, fábrica | B0–B3 |
| **F · Avatar FLAME** | Cabeza FLAME ajustada a fotos tras el mismo contrato | F0–F5 |

---

## Estado actual (resumen)

- ✅ Prototipo de cara paramétrica funcionando (10 formas, 7 peinados, catálogos de rasgos, 10 emociones, 6 reacciones, aleatorio, emociones propias).
- ✅ Escenarios de fondo (A1) implementados y publicados; pestañas **Avatar** y **Escenario** al mismo nivel. Falta la revisión visual en el navegador.
- 📝 Fondos paramétricos (A3–A6): spec ampliada con escenas procedurales (ciudad, bosque, paisaje) en 3 niveles de detalle; sin código. Cuerpo, backend y FLAME: spec o plan, sin código.
- 📝 Escenario compuesto (2026-12-05): spec en [ESCENARIO.md](specs/ESCENARIO.md) con fases E0–E7 (archivo de escena, luz, piso, objetos, anclaje a objetos, cámara, horizonte, varios avatares); sin código.
- Entorno: Node 26 + npm instalados, `npm install` hecho, el build pasa. **Python no comprobado** (necesario para B0).

---

## Línea A · Frontend

### A0 · Prototipo de cara paramétrica — ✅ hecho
- [x] 10 formas de cabeza con perfil `w(y)` de 5 puntos y ajuste fino
- [x] 7 peinados procedimentales
- [x] Catálogos de nariz, orejas, cejas, ojos y boca
- [x] 15 parámetros de pose, 10 emociones, 6 reacciones, parpadeo, habla, respiración
- [x] Aleatorio (Típico / Variado / Libre) y restaurar base
- [x] Emociones propias en `localStorage` y JSON de pose
- [x] `iniciar.bat` y documentación al día con el código

### A1 · Escenarios de fondo — [spec](specs/ESCENARIOS_FONDO.md) — 🔶 implementado, falta revisión visual
Tamaño: pequeño. Sin dependencias.
- [x] `src/SceneBackground.jsx` con tabla de 8 presets (`color`, `gradient`, `env`)
- [x] Estado `scenario` en `App.jsx` y pestaña «Escenario», al mismo nivel que «Avatar», en la barra izquierda
- [x] Multiplicadores de luz por escenario; `env` anula las luces propias
- [x] Fondo por estilo en línea sobre `.stage` (canvas transparente)
- [x] Extra: Color libre, Imagen local y Transparente
- [ ] Probar en el navegador los 11 escenarios con las 10 formas, pelos oscuros y pieles claras
- [ ] Alojar los HDR en `/public/hdri/` (hoy dependen del CDN de drei)
- [ ] Criterio: cambiar de `dark` a `sunset` y volver restaura exactamente el aspecto original, sin parpadeo

### Fondos paramétricos — A3 → A6 · [spec](specs/FONDOS_PARAMETRICOS.md)

Se avanza **de lo más simple a lo más complejo**, un paso cada vez; no se empieza el siguiente hasta cumplir el criterio del actual. Las escenas «de videojuego» (A5) tienen tres niveles de detalle seleccionables (`detail`: 1 minimalista · 2 low-poly · 3 rico).

#### A3 · Fondos 2d simples (shader a pantalla completa)
- [x] **A3.1** Infraestructura: `src/backgrounds.js` (catálogo + parámetros comunes), `ParametricBackground.jsx` 2d, `BackgroundPanel.jsx` (panel generado desde la tabla), estado `background` en `App.jsx`, escenario «Paramétrico» en la pestaña Escenario, tipo `test`. *Criterio:* un fondo de prueba responde a color y escala en tiempo real. *Verificado:* el shader compila y se dibuja detrás de la cara (captura en Chrome sin interfaz). Pendiente de probar a mano los deslizadores.
- [x] **A3.2** Tipo `gradient` (lineal, radial, cónico; 2–3 colores, ángulo, escala, suavidad; en lineal y cónico `animate` rota el ángulo, en radial desplaza el centro). Sustituye al tipo de prueba. *Criterio:* reproduce el aspecto del preset «Oscuro». *Verificado:* capturas lado a lado casi idénticas; lineal 3 colores y cónico comprobados en Chrome sin interfaz.
- [ ] **A3.3** Tipo `pattern` (rejilla, puntos, rayas, ondas, hexágonos, tablero). *Criterio:* al redimensionar no se deforma.
- [ ] **A3.4** Tipo `flow` (ruido fluido). *Criterio:* animado a ≥ 50 fps; `animate = false` lo deja quieto.
- [ ] **A3.5** Presets de fábrica, guardar los propios (`localStorage`), copiar/pegar JSON. *Criterio:* guardar, recargar y volver a cargar da el mismo fondo.

#### A4 · Fondos 3d abstractos
- [ ] **A4.1** Infraestructura 3d: grupo detrás de la cabeza, niebla, zona libre alrededor de la cabeza, generador pseudoaleatorio con `seed`, ayuda para `InstancedMesh`. *Criterio:* una malla de prueba da paralaje al orbitar y no toca la cabeza.
- [ ] **A4.2** Tipo `shapes` (cubos, esferas, pirámides, toros flotantes). *Criterio:* la misma `seed` da la misma disposición.
- [ ] **A4.3** Tipo `tunnel` (anillos, marcos, hexágonos en profundidad). *Criterio:* ≥ 50 fps con 40 anillos.

#### A5 · Escenas procedurales tipo videojuego (cada una en 3 niveles)
- [ ] **A5.1** Módulo `sky`: hora del día, color del cielo, sol, niebla y luces de la cara acopladas (spec §12.4). *Criterio:* la cara sigue legible a cualquier hora.
- [ ] **A5.2** Escena `city`, **nivel 1** (siluetas por capas).
- [ ] **A5.3** `city`, **nivel 2** (low-poly: calles, ventanas por shader, paletas día/noche/neón).
- [ ] **A5.4** `city`, **nivel 3** (sombras, tráfico, ventanas que parpadean).
- [ ] **A5.5** Escena `forest`, niveles 1 → 2 → 3.
- [ ] **A5.6** Escena `landscape` (colinas, agua, nieve, nubes), niveles 1 → 2 → 3.
- [ ] **A5.7** Degradado automático del nivel 3 al 2 si los fps bajan de 30. *Criterio global de A5:* spec §12.7.

#### A6 · Integración
- [ ] **A6.1** Migrar los fondos de A1 (color, imagen, transparente, HDR) al catálogo único.
- [ ] **A6.2** Aleatorio: Típico, Variado y Libre también eligen fondo (paleta armónica).
- [ ] **A6.3** Ligar el fondo a la emoción activa y a `speaking` (opcional, desactivado por defecto).

### A2 · Cuerpo paramétrico — [spec](specs/CUERPO_PARAMETRICO.md)
Tamaño: pequeño-medio. Sin dependencias.
- [ ] `src/Body.jsx`: cuello + hombros + torso (lathe) + ropa
- [ ] 6 parámetros (`shoulderW`, `torsoLen`, `bodyType`, `neckLen`, `clothingType`, `clothingColor`) y sección «Cuerpo» en la UI
- [ ] Sustituir el cuello y la camisa provisionales de `Face.jsx`
- [ ] Vista «Busto» / «Cara» (cámara parametrizada)
- [ ] Criterio: el cuello conecta sin hueco con las 10 formas

---

## Línea B · Backend y control por IA

### B0 · Puente WebSocket — [spec](specs/B0_PUENTE_WS.md)
Tamaño: medio. **Requiere Python 3.10+.**
- [ ] Comprobar/instalar Python y crear entorno virtual
- [ ] Decidir ubicación: `server/` dentro de este repo (propuesto)
- [ ] `contracts/events.schema.json` (eventos v1)
- [ ] `server/main.py` + `ws.py`: `/ws/{session}`, `/api/health`, `/api/avatars`, token por query
- [ ] `src/useAvatarSocket.js` (reconexión con back-off) y modo `ai` / `manual` en `App.jsx`
- [ ] Arbitraje: el control manual tiene prioridad 5 s tras tocar un slider
- [ ] `scripts/demo_b0.py`
- [ ] Criterio: el script mueve la cara por 5 emociones y termina en `neutral`

### B1 · Orquestador con Claude
Tamaño: medio-grande. Depende de B0. **Requiere clave de API de Anthropic.**
- [ ] `ai/tools.py`: herramientas `express`, `set_pose`, `react`, `look_at` generadas desde `emotions.js`
- [ ] `ai/orchestrator.py`: bucle con *tool use* y *streaming*, historial por sesión
- [ ] Validación y recorte de rangos antes de reenviar al frontend
- [ ] Límites: mensajes/minuto, tope de tokens, modelo en `ANTHROPIC_MODEL`
- [ ] Caja de chat en el frontend (`user_message`)
- [ ] Criterio: al chatear, el avatar expresa emociones coherentes y los valores fuera de rango se recortan

### B2 · Voz (TTS y visemes)
Tamaño: grande. Depende de B1.
- [ ] Elegir proveedor de TTS
- [ ] Eventos de viseme y sincronía de boca con el audio
- [ ] Criterio: la boca sigue al audio

### B3 · Fábrica de avatares como servicio
Tamaño: grande. Depende de B1 y de F1.
- [ ] Subida de fotos, cola de trabajos y *worker* con GPU
- [ ] `/api/avatars` (POST) y `/api/jobs/{id}`
- [ ] Criterio: de tres fotos a un bundle sin usar la terminal

---

## Línea F · Avatar FLAME

Se puede ir en paralelo a B0–B2. **F2 requiere el contrato de manifiesto definido en B0.** Antes de empezar: registrarse y aceptar licencias de FLAME (investigación no comercial; ver PROYECTO_FLAME §3) y disponer de una GPU CUDA.

- [ ] **F0** Entorno de la fábrica + FLAME y ajustadores con una foto de prueba (anotar VRAM en `docs/setup.md`)
- [ ] **F1** Ajuste con 3 fotos + validación (error de reproyección < 2 % frontal y 3/4, < 3 % perfil)
- [ ] **F2** Bundle (`glb` + `manifest.json`) cargado en la app desde el backend
- [ ] **F3** Base semántica (los 15 parámetros mapeados a ψ)
- [ ] **F4** Textura UV, boca, ojos y pelo integrados; FLAME sustituye al prototipo
- [ ] **F5** (opcional) Captura en vivo con MediaPipe

---

## Orden recomendado

```
Ahora   A1 Escenarios ─► A3 Fondos 2d ─► A4 Fondos 3d ─► A5 Escenas ─► A6 Integración
Después A2 Cuerpo ─► B0 Puente WS ─► B1 IA con Claude   (pueden ir en paralelo si se prefiere)
                                            │
Después                                     ├─► B2 Voz
                                            └─► F0 → F1 → F2 → F3 → F4 ─► B3 Subida de fotos
```

Por qué este orden: A1 y A2 son pequeñas, visibles y cambian el encuadre antes de conectar la IA; B0 es la primera fase de la arquitectura y desbloquea todo lo demás; B1 es el primer caso de uso real. FLAME es la apuesta más cara (GPU, licencias) y no bloquea el control por IA, que se prueba antes con el prototipo.

---

## Decisiones abiertas

| # | Decisión | Opciones | Cuándo hace falta |
|---|---|---|---|
| 1 | Dónde vive el backend | `server/` en este repo (propuesto) / repo aparte | Antes de B0 |
| 2 | Estructura de git | `.git` está en la carpeta padre; el proyecto está en `Avatar_3D_V01/` → mover `.git` dentro o mantener | Antes del próximo commit |
| 3 | Clave de API de Anthropic y presupuesto | — | Antes de B1 |
| 4 | Proveedor de TTS | por decidir | Antes de B2 |
| 5 | GPU disponible para la fábrica | local / alquilada | Antes de F0 |
| 6 | Uso comercial o no (licencia FLAME) | FLAME 2023 vs 2023 Open (CC-BY-4.0) | Antes de publicar un bundle |
| 7 | ~~Fondos: estáticos/animados, 2D/3D, estilo~~ | **Resuelta:** interruptor `animate`, 2D y 3D de simple a complejo, 3 niveles de detalle seleccionables | — |

---

## Riesgos principales

- **FLAME con fotos generadas por IA:** geometría incoherente entre vistas; el ajuste multi-vista puede no converger (PROYECTO_FLAME §10).
- **Licencias:** servir `avatar.glb` públicamente es distribuir una malla derivada de FLAME.
- **Coste y seguridad de B1:** la clave solo vive en el servidor, el WebSocket exige token y hay límites de uso.
- **Sin pruebas automáticas:** el proyecto no tiene tests; los criterios de aceptación son visuales. Valorar añadir pruebas para el contrato de eventos en B0.

---

## Registro de cambios

| Fecha | Cambio |
|---|---|
| 2026-11-28 | Documentación sincronizada con el código; creación del roadmap |
| 2026-11-28 | A1 implementado (`SceneBackground.jsx`): 8 presets + color libre, imagen y transparente |
| 2026-11-28 | Pestañas Avatar / Escenario al mismo nivel; commit `066d8e5` publicado |
| 2026-11-28 | Spec de fondos paramétricos y geométricos (A3) |
| 2026-11-28 | Alcance ampliado: escenas procedurales en 3 niveles de detalle; roadmap A3–A6 paso a paso |
| 2026-11-28 | A3.1 hecho: infraestructura de fondos 2d paramétricos (tipo de prueba) |
| 2026-11-28 | A3.2 hecho: tipo `gradient` (lineal, radial, cónico) |
