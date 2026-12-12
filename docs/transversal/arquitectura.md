# Guía de arquitectura v2 — avatar 3D paramétrico con backend desde el inicio

> **Estado actual del repositorio (revisado 2026-12-06):** solo existe el frontend (`src/`: `Face.jsx`, `Body2.jsx`, escenario, objetos, guion…), que se puede **desplegar como sitio estático** (`deploy/`, ver el README y el roadmap, línea D). El backend sigue sin existir y, por el orden acordado (retablo primero), se construye después. Línea M del roadmap (multijugador) reutilizaría el servidor de B0. Backend (`server/`), `contracts/`, `pipeline/`, `public/bundles/`, `data/`, `docker-compose.yml`, `Avatar.jsx`, `FlameFace.jsx` y `useAvatarSocket.js` son **diseño, no código**. Las fases B0–B3 y F0–F5 están todas pendientes. El estado manual (`App.jsx`) ya expone los puntos que consumirían los eventos: `applyEmotion`, `setPose`, `runReaction`, `setSpeaking`.

Complementa a `proyecto_flame.md` (qué se construye y en qué fases). Define **cómo se organiza**. Cambio respecto a la v1: el backend existe desde el primer día y es el plano de control del sistema; el primer caso de uso es el **control del avatar por IA**.

## 1. Decisiones

| Pregunta | Decisión |
|---|---|
| ¿Frontend? | Sí. React + Vite + three.js. **Renderizador puro**: dibuja y anima lo que le llega; no decide qué expresar. |
| ¿Backend? | **Sí, desde la Fase B0.** FastAPI (Python). Único plano de control: orquesta la IA, valida y emite eventos al frontend, sirve avatares y, más adelante, lanza los trabajos de generación. |
| ¿Python? | Sí: backend y fábrica de avatares comparten entorno y código (esquemas, rangos de parámetros). |
| ¿GPU? | CUDA solo en el *worker* de la fábrica (ajuste FLAME). WebGL en el navegador para render. El backend de control (IA, WebSocket, estáticos) **no necesita GPU** y cabe en un VPS pequeño. |
| ¿LLM? | API de Claude con *tool use*. El modelo es configurable por variable de entorno. |

Principio rector: **el backend decide *qué*, el frontend decide *cómo***. Así la arquitectura no cambia cuando se añaden voz, subida de fotos o el avatar FLAME: solo se añaden eventos, servicios o tipos de avatar detrás de los mismos contratos.

## 2. Vista general

```
                       ┌──────────────────────────── BACKEND (FastAPI) ────────────────────────────┐
                       │  /ws/{session}   control en tiempo real (eventos)                         │
   Navegador           │  ai/orchestrator LLM + tool use → eventos validados                       │
┌─────────────────┐ WS │  avatars/        catálogo y bundles (estáticos)                           │
│ Frontend React  │◄──►│  jobs/           cola de trabajos de la fábrica (B3)                      │
│ three.js        │HTTP│  contracts/      esquemas JSON versionados (eventos, manifiesto)          │
│ (renderizador)  │    └───────┬────────────────────────────────────────────────┬──────────────────┘
└─────────────────┘            │ API de Claude (clave solo aquí)                │ trabajos
                               ▼                                                ▼
                          LLM (tool use)                          Fábrica de avatares (Python, CUDA)
                                                                  fotos → FLAME → avatar bundle
```

Contratos entre piezas, todos con esquema JSON y número de versión:
1. **Eventos de control** (backend ↔ frontend, WebSocket).
2. **Avatar bundle** (`avatar.glb` + `manifest.json`: fábrica → backend → frontend).
3. **Herramientas de la IA** (*tool schemas*: backend ↔ LLM).

## 3. Control por IA (primer caso de uso)

### 3.1 Flujo
```
usuario escribe/habla ─► frontend ──WS: user_message──► backend ─► LLM (con tools)
                                                                      │ tool calls + texto
frontend ◄──WS: emotion / pose / reaction / speech── backend ◄── validación y límites
```
1. El frontend envía `user_message`.
2. El orquestador llama al LLM con el historial y las herramientas del avatar, en *streaming*.
3. Cada llamada a herramienta y cada trozo de texto llegan como eventos; el backend los **valida y recorta a los rangos** del manifiesto antes de reenviarlos.
4. El frontend los ejecuta con el `runReaction`, la suavización y el parpadeo existentes.

### 3.2 Herramientas que ve el modelo
El texto del modelo es lo que el avatar **dice**; las herramientas son el lenguaje **no verbal**.

| Herramienta | Entrada | Efecto |
|---|---|---|
| `express` | `emotion` (enum de `emotions.js`), `intensity` 0–1.4, `hold_ms` | cambia a una emoción con intensidad |
| `set_pose` | `params`: subconjunto de los 15 parámetros con valor | ajuste fino (p. ej. solo `browHeight` y `gazeX`) |
| `react` | `reaction` (enum de `reactions.js`) | secuencia completa (buena noticia, confusión…) |
| `look_at` | `x`, `y` en [-1, 1] | dirección de la mirada |

El prompt de sistema le indica que controla una cara, que debe expresar emociones acordes a lo que dice y que no ha de repetir una expresión que ya tiene. Las herramientas y sus rangos se generan a partir de `emotions.js` / manifiesto, nunca a mano, para que no se desincronicen.

### 3.3 Protocolo de eventos (WebSocket, JSON, v1)
Servidor → cliente:
```json
{ "v": 1, "type": "emotion",  "emotion": "happy", "intensity": 0.8, "hold_ms": 1200 }
{ "v": 1, "type": "pose",     "params": { "browHeight": 0.4, "gazeX": -0.3 }, "transition_ms": 250 }
{ "v": 1, "type": "reaction", "reaction": "good-news" }
{ "v": 1, "type": "speech",   "text": "¡Me alegro mucho!", "final": false }
{ "v": 1, "type": "state",    "state": "thinking" | "speaking" | "idle" }
```
Cliente → servidor:
```json
{ "v": 1, "type": "hello",        "avatar_id": "ana", "capabilities": ["morph", "visemes"] }
{ "v": 1, "type": "user_message", "text": "hola" }
```
Los eventos `emotion` y `reaction` reutilizan el formato de `reactions.js`, por lo que el frontend actual los acepta con un adaptador mínimo.

### 3.4 Arbitraje manual vs IA
El panel manual actual emite los mismos eventos, pero localmente. Regla: el último evento gana y el control manual tiene prioridad durante 5 s tras la última interacción del usuario con un slider. Modo `ai` / `manual` seleccionable en el panel.

### 3.5 Reglas de seguridad y coste
- La clave de API vive solo en el backend (variable de entorno).
- El WebSocket exige un token compartido; sin él, cualquiera con la URL gastaría tu cuota.
- Límite de mensajes por minuto y por sesión, y tope de tokens de salida.
- El LLM nunca emite parámetros crudos al frontend: todo pasa por la validación de §3.1.
- Modelo por variable de entorno (`ANTHROPIC_MODEL`), por defecto `claude-sonnet-5-5`; `claude-haiku-5-5` si se prioriza la latencia.

## 4. Frontend (renderizador)

- Stack: React 18, Vite, three, `@react-three/fiber`, `@react-three/drei`.
- Estado de la cara: el vector de 15 parámetros + suavizado exponencial, parpadeo, respiración y habla (`useFaceSimulation` en `Face.jsx`), como ahora.
- Estado del avatar: un único objeto (`useAvatar()`, `src/state/avatarState.js`) con aspecto, cuerpo, postura y posición; sus claves coinciden con las props de `Face`. Las emociones (`useEmotions`), los reproductores de pasos (`useStepPlayer`) y la secuencia en edición (`useSequence`) son hooks aparte. La interfaz son paneles por componente en `src/panels/`.
- Archivos `.json` con `v: 1` para avatar, postura, secuencia y emoción (formatos en el README). Pueden servir de base del manifiesto y de los eventos de la fase B.
- Nueva capa `useAvatarSocket()`: conecta, envía `hello`, recibe eventos y los traduce a cambios de estado.
- Interfaz `<Avatar pose={...} />` común a `Face.jsx` (prototipo) y `FlameFace.jsx` (FLAME). El control por IA funciona con el prototipo desde B1.
- En desarrollo, Vite hace de *proxy* de `/ws` y `/api` hacia FastAPI.

## 5. Avatar bundle (fábrica → backend → frontend)

```
bundle/
├─ avatar.glb        # malla FLAME + esqueleto (cuello, mandíbula, 2 ojos) + morph targets + textura
└─ manifest.json
```
```json
{
  "version": 1,
  "flame": "FLAME2023",
  "joints": { "neck": "J_neck", "jaw": "J_jaw", "eyeL": "J_eyeL", "eyeR": "J_eyeR" },
  "morphs": ["psi_0", "psi_1", "..."],
  "params": { "browHeight": { "range": [-1, 1] }, "mouthOpen": { "range": [0, 1] } },
  "semantic": { "browHeight": { "morphWeights": { "psi_1": 1.1 } } },
  "anchors": { "mouthInterior": "jaw", "irisL": "eyeL", "irisR": "eyeR" },
  "hair": "hair.glb"
}
```
`params.*.range` es la fuente de los límites que usa el backend en §3.1. Para el avatar prototipo actual existe un manifiesto equivalente generado desde `emotions.js`.

## 6. Backend (FastAPI)

| Módulo | Responsabilidad | Fase |
|---|---|---|
| `ws.py` | sesiones WebSocket, difusión de eventos | B0 |
| `ai/orchestrator.py` | bucle LLM con *tool use* y *streaming*, historial por sesión | B1 |
| `ai/tools.py` | esquemas de herramientas generados desde `emotions.js` / manifiesto | B1 |
| `contracts/` | JSON Schema de eventos y manifiesto; validación en ambos lados | B0 |
| `avatars.py` | catálogo y servicio de bundles | B0 |
| `speech/` | TTS y *visemes* para sincronizar la boca | B2 |
| `jobs/` | subida de fotos, cola y *worker* de la fábrica | B3 |

Estado: las sesiones de IA en memoria al inicio. Las cuentas, sesiones y objetos de los jugadores ya están en PostgreSQL ([cuentas_y_datos.md](cuentas_y_datos.md)); el historial persistente de la IA irá en esa misma base. Un único proceso `uvicorn` basta mientras haya un solo worker de GPU.

**API HTTP mínima:**
| Método | Ruta | Función |
|---|---|---|
| GET | `/api/avatars` | lista de avatares disponibles |
| GET | `/api/avatars/{id}/bundle/{file}` | `avatar.glb`, `manifest.json` |
| POST | `/api/avatars` | (B3) subir fotos y crear trabajo |
| GET | `/api/jobs/{id}` | (B3) estado y error de validación |

## 7. Fábrica de avatares (Python, offline, GPU)

- Python 3.10+, PyTorch con CUDA, dependencias fijadas con `uv` o `conda` y lockfile.
- CLI independiente: `python -m pipeline.run --photos data/ana --out bundle/ana`.
- Etapas: `01_preprocess` → `02_fit_flame` → `03_validate` → `04_texture` → `05_semantic_basis` → `06_export_gltf`.
- Solo `02_fit_flame` necesita GPU de verdad. La VRAM mínima depende de cada ajustador: se mide en la Fase 0 y se anota en `docs/setup.md`.
- En B3 el backend la invoca como *worker* en la máquina con GPU (cola en proceso; RQ solo si hay más de un worker).

## 8. Dónde se usa la GPU

| Componente | Dónde | GPU |
|---|---|---|
| Ajuste FLAME | worker de la fábrica | CUDA |
| Textura, base semántica, exportación | worker | no |
| Orquestador de IA, WebSocket, estáticos | backend | **no** |
| Render del avatar | navegador | WebGL |
| Captura en vivo (opcional) | navegador | WebGL/WASM |

## 9. Despliegue

- **Local:** `uvicorn` + `npm run dev`; la fábrica por CLI.
- **VPS sin GPU:** nginx/Caddy delante de FastAPI (HTTPS, WebSocket) + frontend compilado estático + bundles. Esto cubre B0–B2 completos.
- **Con subida de fotos (B3):** el VPS sigue sin GPU; el *worker* corre en una máquina con GPU (tu equipo local o un servidor alquilado) y se conecta al backend por la API de trabajos. El VPS no necesita GPU en ningún momento.
- `docker compose` con servicios `api` y `worker` cuando se separe el despliegue.

## 10. Privacidad

- Fotos y `landmarks.json` en `data/`, fuera de git y fuera de cualquier carpeta servida.
- `avatar.glb` contiene geometría y textura derivadas de la cara: autenticación en el servidor para servirlo (token o autenticación básica en nginx).
- Los mensajes del usuario se envían a la API de Claude: avisar de ello si el sistema lo usa más de una persona.

## 11. Estructura del repositorio

```
face3d/
├─ src/                    # frontend (App, emotions, reactions, Avatar, Face, FlameFace, useAvatarSocket)
├─ server/
│  └─ app/ (main.py, ws.py, avatars.py, ai/{orchestrator,tools}.py, speech/, jobs/)
├─ contracts/              # events.schema.json, manifest.schema.json (versionados)
├─ pipeline/               # fábrica de avatares (Python, CLI)
├─ public/bundles/         # bundles (o carpeta servida por el backend)
├─ data/                   # fotos y landmarks (privado)
├─ docs/ (proyecto_flame.md, arquitectura.md, setup.md)
└─ docker-compose.yml
```

## 12. Fases (reordenadas: backend primero)

| Fase | Entrega | Criterio de aceptación |
|---|---|---|
| **B0** | FastAPI + WebSocket + contratos + `useAvatarSocket`; IA simulada con un guion | un script del servidor mueve la cara actual por WebSocket |
| **B1** | Orquestador con Claude y *tool use* | al chatear, el avatar expresa emociones coherentes; los valores fuera de rango se recortan |
| **B2** | TTS y *visemes* | la boca se sincroniza con el audio |
| **B3** | Subida de fotos + cola + *worker* de la fábrica | de tres fotos a un bundle sin usar la terminal |
| **F0–F4** (+F5 opcional) | FLAME (ver `proyecto_flame.md` §9) detrás del mismo manifiesto; F2 requiere el contrato de B0 | el avatar FLAME sustituye al prototipo sin cambiar el backend |

## 13. Decisiones registradas

1. El backend existe desde B0 y es el único plano de control; el frontend no llama directamente a la API del LLM.
2. Tres contratos con esquema JSON y versión: eventos, manifiesto, herramientas.
3. El backend valida y recorta todo lo que sale del LLM antes de llegar al frontend.
4. Los eventos de emoción reutilizan el formato de `reactions.js`.
5. El backend de control no requiere GPU; la GPU se reserva al worker de la fábrica.
6. `Face.jsx` y `FlameFace.jsx` conviven tras la misma interfaz `<Avatar>`.
7. FastAPI con un único proceso y un único worker; sin broker de mensajes mientras haya una sola GPU.
8. Clave de API solo en el servidor; WebSocket con token y límite de uso.
9. El origen de coordenadas de cada avatar es el centro de su cabeza; el escenario tiene el suelo en Z = 0 y la altura de cada avatar se calcula por contacto con el suelo (ver `coordenadas.md`). Ejes diestros con Z arriba solo para presentación; el código usa Y arriba.
10. Postura, secuencia, emoción y avatar se guardan como archivos `.json`, no en `localStorage`: el almacenamiento del navegador es distinto en cada puerto de Vite y se perdían datos. Excepción conocida: las emociones propias de la lista siguen en `localStorage`.
11. Escenario (el espacio 3D, hoy solo el suelo) y fondo (lo que se ve detrás) son conceptos separados.
12. El anclaje al suelo es cinemático (contacto de esferas y suelas), no física. Un motor de física (p. ej. rapier) solo se justificaría para caídas, inercia o colisiones entre avatares.
13. El estado de un avatar es un objeto único para poder tener varios avatares; la superficie de la cabeza viaja por contexto y no por una variable global.
