# Face3D · avatar 3D paramétrico

Cara 3D con emociones paramétricas (React 18 + Vite + three.js / react-three-fiber). Todo el aspecto del avatar —cabeza, pelo, ojos, cejas, boca, nariz, orejas, colores— se define con parámetros y se puede editar en vivo o generar al azar. Es el **prototipo / renderizador**; el backend y el avatar FLAME están planificados en `docs/` pero **todavía no existen**.

## Arrancar

Requiere Node.js 18 o superior.

```bash
npm install
npm run dev              # desarrollo
npm run build            # build normal (dist/)
```

- **Windows:** doble clic en `iniciar.bat` (instala dependencias la primera vez y abre el navegador).
- **Un único `index.html` autocontenido:** `SINGLE=1 npm run build` en bash; en PowerShell `$env:SINGLE=1; npm run build`; en cmd `set SINGLE=1 && npm run build`.

## Interfaz

| Zona | Contenido |
|---|---|
| **Barra izquierda** | Dos pestañas al mismo nivel: **Avatar** (secciones plegables: Cabeza (forma, redondeo, piel, ajuste fino), Pelo, Ojos, Cejas, Boca, Nariz, Orejas) y **Escenario** (fondo y luces). |
| **Centro** | Lienzo 3D. Órbita con el ratón (sin desplazamiento lateral, distancia 3.6–10). Insignia con la emoción actual. |
| **Botones del lienzo** | `↺ Base` restaura el avatar por defecto. `Típico`, `Variado` y `Libre` generan un avatar aleatorio (ver abajo). |
| **Barra derecha · Control** | Emociones (con intensidad 0–140 % y emociones propias guardables), Reacciones, Control directo de los 15 parámetros y JSON de la pose. |

### Aleatorio
- **Típico:** distribución normal alrededor de cada forma, picks ponderados, nunca falta ningún rasgo.
- **Variado:** igual, pero pueden faltar pelo, cejas, boca, nariz u orejas.
- **Libre:** todo uniforme al azar, incluido el perfil de anchura.

### Emociones propias
«Guardar como…» almacena la pose actual en `localStorage` (clave `face3d.customEmotions`). Se pueden eliminar con la `×`. La pose se puede ver/pegar como JSON (solo se aceptan las 15 claves conocidas, recortadas a su rango).

## Estructura

```
src/
├─ main.jsx        punto de entrada
├─ App.jsx         estado, paneles, aleatorio, reacciones, emociones propias
├─ SceneBackground.jsx  escenarios de fondo y luces
├─ backgrounds.js       catálogo de fondos paramétricos (tipos y parámetros)
├─ ParametricBackground.jsx  fondo 2d: plano a pantalla completa con shader
├─ BackgroundPanel.jsx  panel de parámetros generado desde la tabla del tipo
├─ Face.jsx        escena: cabeza, rasgos, cuello/camisa provisionales, simulación
├─ headShapes.js   10 formas de cabeza (superelipsoide + perfil de anchura)
├─ hair.js         7 peinados procedimentales
├─ parts.js        catálogos de nariz, orejas, cejas, ojos y boca
├─ emotions.js     15 parámetros (PARAM_DEFS), 10 emociones, mezcla de poses
├─ reactions.js    6 reacciones (secuencias de emociones)
└─ styles.css
docs/              ROADMAP, arquitectura, plan FLAME, tipos de cabeza y specs
```

## Cómo funciona

### Cabeza (`headShapes.js`)
Superelipsoide con perfil de anchura `w(y)` definido por **5 puntos de control** (barbilla, mandíbula, pómulos, sienes, coronilla) interpolados con Catmull-Rom. `e = 1` es una esfera y `e → 0` una caja; cada forma tiene su propio intervalo `eRange` que recorre el deslizador «Redondeo». Detalle y valores de las 10 formas en [docs/TIPOS_DE_CABEZA.md](docs/TIPOS_DE_CABEZA.md).

- Malla de 120 anillos × 160 segmentos (~38 000 triángulos), repartidos por longitud de arco (`arcParam`) y con normales de pliegue a π/5.
- `surfaceZ(x, y)` tiene **fórmula cerrada**: ojos, cejas, boca, nariz y mejillas se apoyan sobre ella y se recolocan solos al cambiar de forma. Anchuras de boca, mejillas y separación de ojos se adaptan a `halfWidth(y)`.
- **Ajuste fino:** cuatro deslizadores (Barbilla, Mandíbula, Pómulos, Frente) modifican los cuatro primeros puntos de `w`; la coronilla no es editable.

### Simulación (`Face.jsx → useFaceSimulation`)
La pose objetivo se suaviza con un muelle exponencial (`1 − e^(−9·dt)`) y se añaden: parpadeo aleatorio (cada 1,8–5,8 s), habla simulada (`speaking`), respiración (escala ±0,3 %) y micro-movimientos de cabeza. Cuando hay una emoción activa, mover un deslizador pasa a «Pose manual».

### Pose, emociones y reacciones
- 15 parámetros en 5 grupos (ojos, cejas, boca, piel, cabeza y mirada), con rangos en `PARAM_DEFS`.
- Emoción = pose con nombre (solo los parámetros que difieren de `NEUTRAL`): neutral, alegría, tristeza, enfado, sorpresa, miedo, asco, desprecio, pensativo, vergüenza. `emotionPose(e, k)` interpola desde neutral; `k > 1` exagera.
- Reacción = secuencia `{emotion, intensity?, hold, speak?}`: buena noticia, mala noticia, algo te molesta, confusión, incomodidad, mal chiste.

### Pelo (`hair.js`)
Opciones: sin pelo, corto, flequillo, largo, mohicano, voluminoso y coleta, con selector de color.
- **Cascarón** (corto, flequillo, largo, voluminoso, coleta): la malla de la cabeza desplazada a lo largo de sus normales; el grosor depende de la altura respecto a una línea de nacimiento `HAIRLINE[estilo](f)` (f = 1 frente, 0 laterales, −1 nuca). Se hunde `DELTA` (0,025) en la piel y no usa `polygonOffset`, así la línea del pelo no tiene escalones.
- **Cortina** (largo): lámina colgante bajo el cascarón. **Mohicano**: cinta con púas por el meridiano. **Coleta**: cilindro cónico con goma.

### Rasgos (`parts.js` + `Face.jsx`)
Cada catálogo es una tabla de parámetros: añadir un tipo es añadir una entrada.
- **Nariz** (`NOSES`): ninguna, normal, pequeña, aguileña, ancha, larga. Una sola malla: unión suave (`smax`) de cuatro elipsoides (puente, punta, dos alas) con la superficie de la cabeza como campo de alturas. Limitación: sin voladizo bajo la punta.
- **Orejas** (`EARS`): ninguna, normales, pequeñas, grandes, de soplillo, puntiagudas. Pegadas al costado y giradas según la pendiente lateral (acotada a ±0,7 rad). Con pelo largo o voluminoso quedan tapadas.
- **Cejas** (`BROWS`): ninguna, naturales, gruesas, finas, arqueadas, rectas, angulosas, pobladas, monoceja.
- **Ojos** (`EYES`): normales, grandes, pequeños, rasgados, caídos, de gato, de cabra, anime, puntos. Color del iris independiente (desactivado en «puntos»).
- **Boca** (`MOUTHS`): ninguna, normal, finos, carnosos, ancha, pequeña, torcida, dentuda, puchero, línea, rectangular. Color de labios independiente. Los parámetros del tipo se suman a la pose, así que hablar y las emociones funcionan con cualquiera.

### Escenarios (`SceneBackground.jsx`)
11 escenarios: Oscuro (por defecto), Estudio, Gris suave, Atardecer, Amanecer, Ciudad, Bosque, Noche, Color libre, Imagen (archivo local) y Transparente. Los de color, degradado, imagen y transparente se pintan con el CSS de `.stage` y escalan las luces; los cinco HDR (`Environment` de drei) dan fondo y luz, y necesitan conexión la primera vez. `↺ Base` vuelve a «Oscuro».

### Cuello y torso (provisional)
`Face.jsx` dibuja un cilindro de cuello (radio `neckRadius` = 0,2) y un elipsoide de color fijo como hombros/camisa. No son configurables y no siguen a la cabeza. La spec del cuerpo paramétrico está en [docs/specs/CUERPO_PARAMETRICO.md](docs/specs/CUERPO_PARAMETRICO.md).

## Añadir cosas
- **Forma de cabeza:** entrada en `SHAPES` y en `DIM` (`a, b, d`, `w[5]`, `eRange` opcional) en `headShapes.js`; si interviene en el aleatorio, añadir su peso en `W.shape` de `App.jsx`.
- **Nariz, orejas, cejas, ojos, boca:** entrada nueva en el catálogo de `parts.js` (y su peso en `W` de `App.jsx` para el modo aleatorio).
- **Peinado:** entrada en `HAIRS` y, si es cascarón, en `HAIRLINE` y `THICK` de `hair.js`.
- **Emoción:** entrada en `EMOTIONS` con los parámetros que difieren de `NEUTRAL` (y peso en `W.emo`).

## Estado del proyecto

| Pieza | Estado |
|---|---|
| Prototipo de cara paramétrica (este repo) | ✅ implementado |
| Escenarios de fondo | ✅ implementado (pendiente de revisión visual) |
| Fondos paramétricos y geométricos | 🔶 A3.1 y A3.2 hechos (infraestructura 2d y tipo `gradient`); resto en spec ([FONDOS_PARAMETRICOS.md](docs/specs/FONDOS_PARAMETRICOS.md)) |
| Cuerpo paramétrico | 📝 solo spec |
| Backend FastAPI + puente WebSocket (B0–B3) | 📝 solo spec / plan |
| Avatar FLAME ajustado a fotos (F0–F5) | 📝 solo plan |
