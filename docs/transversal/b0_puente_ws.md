# Spec B0 — Puente WebSocket

> **Estado: pendiente (no implementado).** No existen `server/`, `contracts/`, `scripts/demo_b0.py` ni `src/useAvatarSocket.js`. En el frontend actual, `App.jsx` ya tiene los puntos de enganche equivalentes (`applyEmotion`, `setPose`, `runReaction`, `setSpeaking`), que son los que deberían llamar los callbacks del hook.

**Criterio de aceptación:** un script Python mueve la cara del avatar actual enviando eventos por WebSocket.

---

## 1. Estructura de archivos

```
server/
├─ main.py              # arranque uvicorn, CORS, rutas HTTP
├─ ws.py                # gestión de sesiones WebSocket
(contracts/ en la raíz del repo, ver arquitectura.md §11)
   └─ events.schema.json
```

---

## 2. Protocolo de eventos (v1)

### Servidor → cliente

| type | campos obligatorios | efecto en frontend |
|---|---|---|
| `emotion` | `emotion` (enum), `intensity` 0–1.4, `hold_ms` | llama a `emotionPose` y actualiza pose |
| `pose` | `params` (subconjunto de los 15), `transition_ms` | actualiza parámetros individuales |
| `reaction` | `reaction` (enum de `reactions.js`) | ejecuta `runReaction` |
| `speech` | `text`, `final` bool | activa `speaking` mientras `final=false` |
| `state` | `state`: `"thinking"` \| `"speaking"` \| `"idle"` | muestra indicador en badge |

Wrapper común:
```json
{ "v": 1, "type": "<tipo>", ...campos }
```

### Cliente → servidor

```json
{ "v": 1, "type": "hello",        "avatar_id": "proto" }
{ "v": 1, "type": "user_message", "text": "hola" }
```

---

## 3. FastAPI — rutas B0

| Método | Ruta | Función |
|---|---|---|
| `WS` | `/ws/{session_id}` | sesión de control en tiempo real |
| `GET` | `/api/health` | `{"ok": true}` |
| `GET` | `/api/avatars` | lista `[{"id":"proto","label":"Prototipo"}]` |

Autenticación mínima: token en query param `?token=<SECRET>`. Sin token → cierre 1008.

---

## 4. Frontend — hook `useAvatarSocket`

Archivo: `src/useAvatarSocket.js`

```
useAvatarSocket(url, { onEmotion, onPose, onReaction, onSpeech, onState })
  → { send, connected }
```

- Se conecta en mount, reconecta con back-off exponencial (máx 30 s).
- Envía `hello` al conectar.
- Despacha eventos recibidos a los callbacks correspondientes.
- En `App.jsx` (aún no existe el estado `mode`): cuando `mode === 'ai'`, los callbacks del hook reemplazan a los handlers manuales.

---

## 5. Enumeraciones válidas (generadas desde `emotions.js`)

Emociones: `neutral`, `happy`, `sad`, `angry`, `surprised`, `fear`, `disgust`, `contempt`, `thinking`, `embarrassed`

Reacciones: los `id` de `REACTIONS` en `reactions.js` (`good-news`, `bad-news`, `annoyed`, `confusion`, `awkward`, `bad-joke`). Nota: `REACTIONS` es un array, no un objeto.

Los 15 parámetros de pose y sus rangos viven en `emotions.js → PARAM_DEFS` (array de objetos `{group, key, label, min, max}`). El backend los lee al arrancar para validar eventos `pose`.

---

## 6. Script de prueba (criterio de aceptación)

`scripts/demo_b0.py` — simula una IA enviando 5 emociones en secuencia:

```
python scripts/demo_b0.py --url ws://localhost:8000/ws/test --token dev
```

Salida esperada: la cara en el navegador cambia de expresión cada 2 s, terminando en `neutral`.

---

## 7. Variables de entorno

```
WS_TOKEN=dev            # token de acceso (cambiar en producción)
PORT=8000
FRONTEND_ORIGIN=http://localhost:5173   # puerto por defecto de Vite (vite.config.js no fija otro)
```

---

## 8. Dependencias Python

```
fastapi>=0.111
uvicorn[standard]>=0.29
websockets>=12
python-dotenv>=1.0
```
