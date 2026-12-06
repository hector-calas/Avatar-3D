# Spec — Fondos paramétricos y geométricos

> **Estado (revisado 2026-12-06): en curso, con una variante.** Hechos A3.1 (infraestructura 2d: `backgrounds.js`, `ParametricBackground.jsx`, `BackgroundPanel.jsx`) y A3.2 (tipo `gradient`), y además dos tipos que no estaban en el plan original: **`sky`** (cielo con degradado, sol, nubes, estrellas y siluetas de horizonte) y **`room`** (sala con paredes lisa, shoji, madera o ladrillo, zócalo y techo), descritos en [entorno.md](entorno.md); `BG_TYPES` tiene hoy solo `room`, `sky` y `gradient`. Sin implementar: `pattern`, `flow` (A3.3–A3.5), los fondos 3d abstractos (A4), las escenas de videojuego por niveles (A5, cuyo papel cubren en parte los objetos y las escenas generadas de [escenarios_listos.md](escenarios_listos.md)) y la integración con el aleatorio (A6). Notas de implementación: los shaders trabajan con colores sRGB «crudos» (igual que CSS); los tipos pueden cambiar el valor por defecto de un parámetro común con `overrides` y ocultar parámetros con `showIf`. Especificación aprobada en líneas generales. Amplía y, a medio plazo, sustituye a [escenarios_fondo.md](../../historico/escenarios_fondo.md): los fondos actuales (color, degradado CSS, imagen, transparente, HDR de drei) pasarían a ser tipos más del mismo catálogo. Alcance ampliado el 2026-11-28 con **escenas procedurales tipo videojuego** (ciudad, bosque, paisaje) en tres niveles de detalle seleccionables (§12). El orden de trabajo está en el [roadmap](../../ROADMAP.md).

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

Las fases y sus pasos están en [ROADMAP.md](../../ROADMAP.md) (A3 → A6), ordenados **de lo más simple a lo más complejo**. Resumen:

| Fase | Entrega |
|---|---|
| **A3** | Fondos 2d simples: infraestructura, degradado, patrón, ruido, presets |
| **A4** | Fondos 3d abstractos: infraestructura 3d, formas flotantes, túnel |
| **A5** | Escenas procedurales «de videojuego»: cielo y hora del día, ciudad, bosque, paisaje |
| **A6** | Integración: migrar los fondos de A1, ligado a emoción y voz, aleatorio |

## 10. Decisiones tomadas

| # | Decisión | Resolución |
|---|---|---|
| 1 | Estático o animado | Interruptor `animate` en todos los tipos |
| 2 | 2D, 3D o ambos | Ambos, de menos a más complejo (A3 → A5) |
| 3 | Estilo de las escenas | **Los tres niveles de detalle, seleccionables** (§12.1) |
| 4 | HDR de drei | Se mantienen como un tipo más hasta A6 |
| 5 | Ligado a emoción y voz | Opcional, fase A6, desactivado por defecto |

## 11. Riesgos

- **Compatibilidad de shaders:** los shaders GLSL deben mantenerse en `mediump`/WebGL1-compatibles para no fallar en equipos antiguos.
- **Legibilidad de la cara:** un fondo muy contrastado la tapa; `softness` y los presets de fábrica deben probarse con todos los rasgos.
- **Alcance:** el catálogo puede crecer sin fin; se avanza por pasos pequeños y no se empieza la siguiente fase hasta cumplir los criterios de la anterior.
- **Iluminación coherente (A5):** si las luces de la cara no siguen al cielo, el avatar parece pegado sobre la escena; se resuelve con el módulo `sky` (§12.4).
- **Rendimiento (A5):** el nivel 3 es opcional y se puede degradar automáticamente a 2 si los fps bajan de 30.

## 12. Escenas procedurales (A5)

Escenas 3D de estilo videojuego —ciudad con edificios geométricos, bosque, paisaje— generadas por código a partir de `seed` y parámetros, sin modelos descargados. Son tipos `3d` del mismo catálogo (§3) con una función `generate(seed, params)` que devuelve la geometría.

### 12.1 Niveles de detalle (selector `detail`)

Un solo parámetro, `detail` ∈ {1, 2, 3}, presente en todas las escenas procedurales. **Cada nivel incluye al anterior.**

| Nivel | Nombre | Qué incluye | Coste |
|---|---|---|---|
| **1** | Minimalista | Siluetas planas de un solo color por capa (`MeshBasicMaterial`), niebla de color, sin luces propias | Mínimo |
| **2** | Low-poly | Volumen con sombreado plano (`flatShading`), ventanas o copas, `InstancedMesh`, niebla, luz coherente con el cielo | Medio |
| **3** | Rico | Sombras proyectadas acotadas, movimiento (agua, nubes, tráfico, hojas), partículas, brillo simple | Alto |

### 12.2 Escenas

| id | Etiqueta | Contenido base (nivel 1) | Añadido en nivel 2 | Añadido en nivel 3 |
|---|---|---|---|---|
| `city` | Ciudad | Bloques de altura variable en siluetas por capas | Cuadrícula de calles, ventanas por shader, paleta día/noche/neón | Luces de tráfico, ventanas que parpadean, sombras |
| `forest` | Bosque | Siluetas de pinos y copas en capas | Troncos y copas facetadas, rocas, suelo | Hojas al viento, rayos de luz, niebla baja |
| `landscape` | Paisaje | Colinas y montañas en capas | Terreno por ruido, agua plana, nieve en cimas | Olas, nubes que se mueven, reflejos |

### 12.3 Parámetros

Comunes a las tres: `seed`, `detail`, `timeOfDay` (0–24 h), `fogDensity` (0–1), `palette` (`natural` | `neon` | `mono` | `autumn`), `density` (0–1), `animate`.

| Escena | Propios |
|---|---|
| `city` | `maxHeight`, `streetWidth`, `windowDensity` |
| `forest` | `treeMix` (pino ↔ frondoso), `treeHeight`, `season` |
| `landscape` | `amplitude`, `waterLevel`, `snowLine` |

### 12.4 Cielo y hora del día (infraestructura compartida)

Un módulo `sky` calcula, a partir de `timeOfDay` y `palette`: color del cielo (degradado), color y dirección del sol, color de la niebla y color e intensidad de las luces de la cara. **La cara debe parecer estar dentro de la escena:** las luces del avatar se modulan con ese resultado (hasta un ±40 % respecto a las luces base, para que nunca se pierda legibilidad).

### 12.5 Encuadre y zona libre

- La cabeza está en el origen y la cámara orbita a 3.6–10 unidades. Las escenas se generan **a partir de z ≈ −4** y se dejan **libres** un cilindro de radio 3 alrededor del eje de la cabeza y todo lo que esté por delante del plano z = −2.
- Con órbita completa se genera la escena en 360° a menor densidad; por defecto se limita el ángulo de órbita en las escenas procedurales (a ±75° horizontales) y se activa la órbita completa con una opción.
- La niebla funde lo lejano con el color del cielo y evita que la escena compita con la cara.

### 12.6 Rendimiento

- Siempre `InstancedMesh`: una llamada de dibujo por tipo de objeto.
- Topes por nivel (1 / 2 / 3): edificios 400 / 1 500 / 3 000; árboles 300 / 1 200 / 3 000; terreno 64² / 128² / 192² vértices.
- Sombras solo en el nivel 3, con un mapa pequeño (1024) y un frustum ajustado a la cabeza.
- Regeneración: al cambiar `seed` o parámetros estructurales se regenera la geometría (con *debounce* de 150 ms en los deslizadores); los de color y luz solo cambian uniformes.

### 12.7 Criterios de aceptación de A5

1. Cada escena es reconocible en los tres niveles y el nivel 1 es siempre el más limpio detrás de la cara.
2. Cambiar `detail`, `seed` o `timeOfDay` actualiza la escena en menos de 0,5 s.
3. La cara conserva la legibilidad (ojos, cejas, boca) en todas las horas del día.
4. La escena nunca atraviesa la cabeza ni el cuello al orbitar.
5. Nivel 1 ≥ 60 fps, nivel 2 ≥ 50 fps, nivel 3 ≥ 30 fps en un equipo medio.
6. La misma `seed` y los mismos parámetros dan siempre la misma escena.
