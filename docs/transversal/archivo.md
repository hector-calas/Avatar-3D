# Spec — Menú Archivo y formatos de archivo `.json`

> **Estado: hecho (2026-12-06).** Menú **☰ Archivo** (`panels/FileMenu.jsx`) y los lectores y escritores de cada tipo (`state/*File.js`, `state/storage.js`, `panels/*File.jsx`). Esta spec es el **contrato único de los formatos**: antes solo había una tabla en el README. Los formatos serán el contrato de datos del backend ([arquitectura.md](arquitectura.md)).

> **Cambio 2026-12-12 (recinto cerrado, mercado M1b):** el jugador ya no guarda ni abre archivos `.json` del ordenador. «Guardar» manda lo suyo a su cuenta (`POST /api/yo/guardar`, modelo `borrador` propio) y «Cargar» es «☁ Mi colección» (lo obtenido en el mercado y lo guardado). Los formatos de esta spec siguen siendo el contenido de cada modelo. Ver [mercado.md](mercado.md) §1b.

**Criterio de aceptación:** todo lo que el usuario guarda en disco sale como un `.json` con versión, se valida al cargar (claves desconocidas, tipos y rangos incorrectos se descartan sin romper nada) y los archivos antiguos se siguen leyendo.

## 1. Reglas generales

- **Siempre archivo, nunca `localStorage`** para datos del usuario (se pierde al cambiar de puerto de Vite). Única excepción: las emociones propias de la lista (`face3d.customEmotions`, [emociones.md](../izquierda/avatar/emociones.md)).
- **Versión `v`:** los archivos de avatar, postura y secuencia son `v: 2` (v2: el codo va en **grados**, 0–170; los `v: 1` guardaban el codo como 0–1, donde 1 = 90°, y se convierten solos al leer). Los demás llevan su propia versión (tabla de §3).
- **Validación al cargar:** solo se aceptan claves conocidas con el tipo esperado (`parse*`, `sanitize*`); ids desconocidos, números fuera de rango y colores mal formados se descartan.
- **Descarga:** `downloadJson` sustituye los espacios y caracteres raros del nombre por `_`. Lectura: `readJsonFile` / `readJsonFiles` (un evento de `<input type="file">`; la biblioteca de la nube entrega el mismo evento con un archivo descargado, [despliegue.md](despliegue.md)).
- Las **acciones en curso** (caminar, correr, saltar, saludar) no se guardan.

## 2. Menú ☰ Archivo

| Grupo | Botones | Se explica en |
|---|---|---|
| **Avatar** | nombre, `↓ Guardar`, `↑ Cargar` (sustituye la personalización del seleccionado y conserva su posición), «☁ Biblioteca» | [avatares.md](../izquierda/elenco/avatares.md) |
| **Postura y posición** | casilla «Incluir posición en el escenario», Guardar, Cargar | [posturas.md](../izquierda/avatar/posturas.md) |
| **Secuencia de posturas** | nombre, Guardar, Cargar, «Cargar en todos» | [secuencias.md](../derecha/produccion/secuencias.md) |
| **Escena** (piso, fondo, luz, objetos y avatares con sus secuencias) | **Escena nueva** (Construcción), nombre, Guardar, Cargar | [entorno.md](../derecha/mundo/entorno.md) |
| **Ropa** | nombre, Guardar, Cargar | [ropa.md](../izquierda/avatar/ropa.md) |
| **Emoción** (expresión actual) | nombre, Guardar, Cargar | [emociones.md](../izquierda/avatar/emociones.md) |

Cada tipo se puede guardar y cargar también desde su pestaña (Posturas, Secuencias, Ropa, Entorno, Objetos → Piezas y Registro, Guion → Archivo).

## 3. Formatos

| Archivo | Forma | Versión | Código | Notas |
|---|---|---|---|---|
| **Avatar** | `{ v, name, <aspecto>, <cuerpo>, <postura>, <posición>, pose, emotionId, intensity }` | 2 | `state/avatarState.js` (`SAVED_KEYS`) | Todas las claves de `makeDefaults()` salvo las acciones en curso. Los anteriores a `sex` cargan neutros |
| **Postura** | `{ v, type: 'posture', name, pose: { arR…kL, twR, twL, hrR, hrL, tb, tl, tt, hy, hh, hp, hl, sp, yaw }, pos?: { x, y, yaw } }` | 2 | `state/postureFile.js` | `pos` solo si se marca «Incluir posición»; sin altura Z. Acepta `{ postures: {…} }` (usa la primera) |
| **Secuencia** | `{ v, type: 'sequence', name, loop, relative?, steps: [ { name, holdMs, pose, pos?, emotion? } ] }` | 2 | `state/sequenceState.js` | `holdMs` 50–60 000 (defecto 1000); lee `hold` en segundos |
| **Emoción** | `{ v, type: 'emotion', name, pose: { 15 parámetros } }` | 1 | `state/emotionFile.js` | Solo los 15 parámetros conocidos |
| **Ropa** | `{ v, type: 'outfit', name, outfit: { topWear, bottomWear, shoes, beltOn, colores…, garmentP } }` | 1 | `state/outfitFile.js` | Reemplaza todo el vestuario |
| **Escena** | `{ v, type: 'scene', name, stage, floor, light, objects, avatars?, camera?, script?, backdrop: { id, color, background } }` | 1 | `state/sceneFile.js` | `objects`, `avatars`, `camera` y `script` opcionales; una escena sin `avatars` deja los que haya |
| **Pieza** | `{ v, type: 'piece', name, items }` | 2 | `panels/ObjectsTab.jsx` | Grupo de objetos que cuenta como uno ([objetos.md](../derecha/mundo/objetos.md)) |
| **Registro de construcción** | `{ v, type: 'build-log', name, start, entries: [ { ms, label, ops } ], durationMs }` | 1 | `buildLog.js` | Operaciones `add` / `del` / `set` con parche |
| **Guion** | `{ v: 1, type: 'script', bpm, loop, end?, cues: [ { b \| t, do, … } ] }` | 1 | `script.js` | También dentro de la escena (`script`) ([guion.md](../derecha/produccion/guion.md)) |
| **Reparto** | `avatars: [ …formato de avatar… ]` dentro de la escena | — | `state/castFile.js` | Hasta 6; un archivo con más se recorta |

## 4. Carpetas de ejemplo

`Avatars/`, `Escena/<carpeta>/`, `Piezas/`, `Postura y posicion/` (con `Golpes de puno/`, `Patadas/`, `Ananku/`, `Secuencias_combate/`…), `Registros/` y `ropa/`. En el despliegue viajan como `datos/` con un `indice.json` ([despliegue.md](despliegue.md)).

## 5. Límites y pendiente

- Los formatos no tienen un esquema formal (JSON Schema); la validación es el código de cada `parse*`. Para el backend habrá que generar los esquemas ([arquitectura.md](arquitectura.md): contratos).
- Los números de versión no son uniformes (v2 en avatar, postura, secuencia y pieza; v1 en el resto).
- Una escena es una instantánea: cargarla no deshace con Ctrl+Z (la historia de construcción se reinicia con `loadObjects`).
- Las emociones propias no tienen archivo de colección.
