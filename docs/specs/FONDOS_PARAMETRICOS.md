# Spec — Fondos paramétricos y geométricos

> **Estado: propuesta (no implementado).** Amplía y, a medio plazo, sustituye a [ESCENARIOS_FONDO.md](ESCENARIOS_FONDO.md): los fondos actuales (color, degradado CSS, imagen, transparente, HDR de drei) pasarían a ser tipos más del mismo catálogo. Las decisiones marcadas «por confirmar» (§10) tienen un valor por defecto propuesto.

**Criterio de aceptación:** el usuario elige en la pestaña **Escenario** un tipo de fondo generado por código (patrón, formas, ruido, túnel…), ajusta sus parámetros con deslizadores y selectores de color, y el fondo cambia en tiempo real, sin archivos externos ni conexión, sin tapar la cara y sin bajar de 50 fps en un equipo medio.

---

## 1. Idea

El avatar ya es paramétrico (cabeza, rasgos, pose). El fondo sigue la misma lógica: **un tipo + un conjunto de parámetros numéricos y de color**, descritos en una tabla, de modo que añadir un fondo nuevo es añadir una entrada, igual que en `parts.js`.

Ventajas frente a los HDR: sin descargas ni CDN, funciona offline, pesa casi nada, es reproducible (se guarda como JSON) y se puede ligar a emociones y voz.

## 2. Catálogo de tipos

Cada tipo es `2d` (shader en un plano a pantalla completa, sin paralaje) o `3d` (geometría detrás de la cara; al orbitar hay paralaje real).

### 2.1 Primera tanda

| id | Etiqueta | Clase | Descripción |
|---|---|---|---|
| `gradient` | Degradado | 2d | Lineal, radial o cónico, con 2–3 colores |
| `pattern` | Patrón | 2d | Rejilla, puntos, rayas, ondas, hexágonos, tablero |
| `flow` | Ruido fluido | 2d | Manchas de color que fluyen (ruido fbm), estilo nube/humo |
| `shapes` | Formas flotantes | 3d | Cubos, esferas, pirámides o toros dispersos que flotan y giran |
| `tunnel` | Túnel de anillos | 3d | Anillos o marcos concéntricos que se alejan en profundidad |

### 2.2 Parámetros comunes

Todos los tipos aceptan estos parámetros, además de los suyos:

| Clave | Rango | Defecto | Descripción |
|---|---|---|---|
| `colorA` | color | `#1b2233` | color principal / fondo |
| `colorB` | color | `#3d5a8c` | color secundario / trazo |
| `colorC` | color | `#8fb0ff` | acento (si el tipo lo usa) |
| `scale` | 0.2–4 | 1 | tamaño de la unidad del patrón o de las formas |
| `speed` | 0–3 | 0.4 | velocidad de la animación |
| `animate` | bool | `true` | `false` congela el fondo (y deja de redibujar) |
| `softness` | 0–1 | 0.35 | desenfoque y reducción de contraste para no competir con la cara |
| `intensity` | 0–1.5 | 1 | brillo global del fondo |

### 2.3 Parámetros propios

| Tipo | Clave | Rango / valores | Defecto |
|---|---|---|---|
| `gradient` | `mode` | `linear` \| `radial` \| `conic` | `radial` |
| | `angle` | 0–360° | 90 |
| | `stops` | 2 \| 3 colores | 2 |
| `pattern` | `kind` | `grid` \| `dots` \| `stripes` \| `waves` \| `hex` \| `checker` | `dots` |
| | `thickness` | 0.02–0.5 | 0.12 |
| | `angle` | 0–360° | 0 |
| `flow` | `octaves` | 1–5 | 3 |
| | `contrast` | 0–1 | 0.5 |
| `shapes` | `shape` | `cube` \| `sphere` \| `pyramid` \| `torus` \| `mix` | `mix` |
| | `count` | 3–60 | 18 |
| | `spread` | 2–14 | 7 |
| | `wire` | bool (alambre) | `false` |
| | `seed` | entero | 1 |
| `tunnel` | `kind` | `ring` \| `square` \| `hex` | `ring` |
| | `rings` | 4–40 | 16 |
| | `depth` | 4–40 | 20 |
| | `glow` | 0–1 | 0.5 |

## 3. Modelo de datos

```js
// src/backgrounds.js
export const BG_TYPES = {
  pattern: {
    label: 'Patrón', kind: '2d',
    params: {
      kind:      { label: 'Tipo',   type: 'select', options: ['grid','dots','stripes','waves','hex','checker'], default: 'dots' },
      thickness: { label: 'Grosor', type: 'range', min: 0.02, max: 0.5, step: 0.01, default: 0.12 },
      // …
    },
  },
  // …
}
export const COMMON_PARAMS = { colorA: {…}, colorB: {…}, scale: {…}, speed: {…}, animate: {…}, softness: {…}, intensity: {…} }
```

Estado en `App.jsx`: un solo objeto serializable.

```json
{ "v": 1, "type": "pattern", "params": { "colorA": "#1b2233", "colorB": "#3d5a8c", "kind": "dots", "scale": 1, "speed": 0.4, "softness": 0.35 } }
```

La interfaz se genera a partir de la tabla (`range` → deslizador, `color` → selector, `select` → chips, `bool` → casilla), de modo que **un tipo nuevo no requiere tocar la UI**.

## 4. Renderizado

### 4.1 Tipos 2d
Un único plano (`PlaneGeometry(2,2)`) con `ShaderMaterial`, vértices en coordenadas de clip (`gl_Position = vec4(position.xy, 0.999, 1)`), `depthTest: false`, `depthWrite: false`, `renderOrder: -1`. Así cubre siempre el lienzo y queda detrás de todo, sin z-fighting ni depender de la cámara.

Uniformes: `uTime`, `uRes` (resolución del lienzo, para mantener las proporciones), colores, `uScale`, `uSpeed`, `uSoft`, `uIntensity` y los propios del tipo. Un fragment shader por tipo (`src/bg/<tipo>.frag.js`); el vertex shader es común.

### 4.2 Tipos 3d
Grupo de meshes situado detrás de la cabeza (z entre −3 y −`spread`·2), con `InstancedMesh` cuando hay muchas copias. Materiales sencillos (`MeshStandardMaterial` o `MeshBasicMaterial` con niebla) y **sin sombras**. Movimiento por `useFrame` (rotación y flotación sinusoidal con fase por instancia, a partir de `seed`). El paralaje sale de la propia órbita de la cámara. Se añade una niebla (`fog`) del color `colorA` para fundir lo lejano.

### 4.3 Luces
Los fondos paramétricos usan la iluminación del preset `dark` (multiplicadores 1.0) y no modifican las luces de la cara. Un parámetro opcional `lighting` (`neutral` \| `warm` \| `cool`) tiñe la luz direccional secundaria en una fase posterior.

### 4.4 Rendimiento
- `animate = false` → el shader se evalúa una vez y el lienzo pasa a `frameloop="demand"` mientras no haya pose en movimiento.
- Sin sombras ni postproceso. `dpr` del fondo 2d limitado a 1 (se ve igual con `softness` ≥ 0.2).
- Tope de instancias 3d (60) y de iteraciones de ruido (5 octavas).
- Pausar la animación del fondo con la pestaña oculta.

## 5. Integración con el resto

### 5.1 Fondos actuales como tipos del catálogo
| Hoy (`SCENARIOS`) | Pasa a ser |
|---|---|
| Oscuro, Estudio, Gris suave | presets de `gradient` |
| Color libre | `gradient` con `stops` = 1 o preset `solid` |
| Imagen | tipo `image` (2d, textura local) |
| Transparente | tipo `transparent` |
| HDR (5) | tipo `env` con parámetro `preset` |

Hasta completar la migración conviven: `SceneBackground.jsx` se mantiene y `ParametricBackground.jsx` se añade como un tipo más de la pestaña **Escenario**.

### 5.2 Presets de fondo
Una lista corta de fondos de fábrica (p. ej. «Neón», «Rejilla suave», «Nebulosa», «Cubos», «Túnel»), cada uno `{type, params}`. El usuario puede guardar los suyos (como con las emociones) en `localStorage`, clave `face3d.customBackgrounds`, y copiar/pegar el JSON.

### 5.3 Aleatorio
Los botones Típico / Variado / Libre pueden incluir el fondo: *Típico* elige un preset de fábrica; *Variado* un tipo con paleta armónica; *Libre* parámetros uniformes al azar. Paleta armónica: `colorB` y `colorC` se derivan de `colorA` por rotación de tono (±30°, ±150°).

### 5.4 Ligado a emoción y voz (fase posterior, opcional)
| Fuente | Efecto sobre el fondo |
|---|---|
| Emoción activa | desplazamiento de tono, `speed` y `intensity` (p. ej. alegría: cálido y rápido; tristeza: frío y lento) |
| `speaking` | pulso suave de `intensity` |
Se define como tabla `EMOTION_BG = { happy: { hue: +20, speed: 1.3 }, … }` y un interruptor «Reaccionar a la emoción».

## 6. Interfaz

Pestaña **Escenario** (ya existe, al mismo nivel que **Avatar**):

```
Fondo
  [ Degradado ][ Patrón ][ Fluido ][ Formas 3D ][ Túnel ][ Color ][ Imagen ][ HDR ][ Transp. ]
  ── parámetros del tipo (generados desde BG_TYPES) ──
  Colores: A [■] B [■] C [■]
  Escala ───●──   Velocidad ──●───   Suavidad ──●───   Brillo ───●──
  [x] Animar        [ ] Reaccionar a la emoción
  Presets: [Neón] [Nebulosa] [Cubos] …    Guardar como… [______] [Guardar]
  [ Aleatorio ]   [ Copiar JSON ]  [ Pegar JSON ]
```

## 7. Archivos

### Nuevos
```
src/backgrounds.js              ← catálogo BG_TYPES, COMMON_PARAMS, presets, EMOTION_BG
src/ParametricBackground.jsx    ← renderiza 2d (plano + shader) y 3d (meshes)
src/bg/vertex.js, gradient.frag.js, pattern.frag.js, flow.frag.js
src/bg/Shapes.jsx, Tunnel.jsx   ← tipos 3d
```

### Modificados
| Archivo | Cambio |
|---|---|
| `App.jsx` | estado `background`, panel de parámetros generado, presets y aleatorio |
| `SceneBackground.jsx` | delega en `ParametricBackground` cuando el tipo es paramétrico |
| `styles.css` | estilos mínimos del panel |

## 8. Criterios de aceptación

1. Cada uno de los 5 tipos se ve bien con las 10 formas de cabeza y con pelo oscuro y claro, piel clara y oscura.
2. Todos los deslizadores y selectores actúan en tiempo real, sin parpadeo ni recarga.
3. Con `softness` ≥ 0.35 el fondo no compite visualmente con ojos, cejas y boca.
4. Redimensionar la ventana no deforma los patrones 2d (se mantienen las proporciones).
5. `animate = false` deja el fondo quieto y reduce el trabajo de la GPU.
6. Guardar un preset, recargar la página y volver a cargarlo produce exactamente el mismo fondo (misma `seed`).
7. Ningún fondo del catálogo necesita conexión.
8. Los tipos 3d muestran paralaje al orbitar y no atraviesan la cabeza ni el cuello.

## 9. Fases

| Fase | Entrega |
|---|---|
| **A3a** | `backgrounds.js`, `ParametricBackground` 2d, tipos `gradient` y `pattern`, panel generado desde la tabla, presets de fábrica |
| **A3b** | Tipo `flow` (ruido), guardar/pegar JSON, aleatorio |
| **A3c** | Tipos 3d `shapes` y `tunnel` |
| **A3d** | Migración de color, imagen, transparente y HDR al catálogo; ligado a emoción y voz |

## 10. Decisiones por confirmar

| # | Pregunta | Propuesta por defecto |
|---|---|---|
| 1 | ¿Estáticos, animados o con interruptor? | Con interruptor (`animate`), animado por defecto |
| 2 | ¿2D, 3D o ambos? | Ambos: 2d en A3a/A3b, 3d en A3c |
| 3 | ¿Los HDR de drei se mantienen? | Sí, como un tipo más, hasta tener HDR propios en `public/hdri/` |
| 4 | ¿Hace falta ligar el fondo a la emoción? | Opcional, fase A3d, desactivado por defecto |

## 11. Riesgos

- **Compatibilidad de shaders:** los shaders GLSL deben mantenerse en `mediump`/WebGL1-compatibles para no fallar en equipos antiguos.
- **Legibilidad de la cara:** un fondo muy contrastado la tapa; `softness` y los presets de fábrica deben probarse con todos los rasgos.
- **Alcance:** el catálogo puede crecer sin fin; se limita a 5 tipos hasta validar el diseño de la tabla de parámetros.
