# Spec — Rostro (pestaña **Rostro**, grupo Avatar, barra izquierda)

> **Estado: hecho (2026-12-06).** Pestaña `rostro` · panel `panels/FaceTab.jsx` · código en `headShapes.js`, `parts.js`, `hair.js`, `sexMorph.js`, `Face.jsx` · formas de cabeza en [tipos_de_cabeza.md](tipos_de_cabeza.md). Esta spec reúne lo que antes estaba solo en el README.

**Criterio de aceptación:** el usuario define la cabeza y todos sus rasgos (forma, proporciones, pelo, ojos, cejas, boca, nariz, orejas, barba y bigote, color de piel y sexo) con deslizadores y catálogos, los ve cambiar en tiempo real sobre las 10 formas de cabeza sin que ningún rasgo se salga de la cara, y todo se guarda en el archivo del avatar.

## 1. Interfaz: secciones de la pestaña

| Sección | Qué hay | Código |
|---|---|---|
| **Sexo** | Chips Hombre / Neutro / Mujer y deslizador Masculino ↔ Femenino (−1 a 1, 0 = neutro). «Mujer» quita además bigote y barba | `sexMorph.js`, clave `sex` |
| **Cabeza** | Las 10 formas, deslizador Redondeo, color de piel, «Proporciones y rasgos» (ancho y alto de la cabeza, separación de los ojos, altura de ojos y cejas, altura y anchura de la boca) y «Ajuste fino» (Barbilla, Mandíbula, Pómulos, Frente) | `headShapes.js`, claves `shape`, `rounding`, `wAdj`, `skin`, `headW`, `headH`, `eyeSpacing`, `eyeLift`, `mouthLift`, `mouthW` |
| **Pelo** | Peinados normales y femeninos (aparte) y color | `hair.js`, claves `hair`, `hairColor` |
| **Peluquería** | Parámetros del peinado *Personalizado* y cinco puntos de partida | `HAIR_CTRL`, `HAIR_PRESETS`, clave `hairP` |
| **Ojos** | Catálogo y color del iris | `EYES`, `eyes`, `eyeColor` |
| **Cejas** | Catálogo | `BROWS`, `brows` |
| **Boca** | Catálogo y color de labios | `MOUTHS`, `mouth`, `lipColor` |
| **Nariz** | Subpestañas Orgánicas / Pirámides, catálogo y ajustes | `NOSES`, `NOSE_CTRL`, `nose`, `noseP` |
| **Orejas** | Catálogo | `EARS`, `ears` |
| **Barba / Bigote** | Catálogos y color común | `MUSTACHES`, `BEARDS`, `mustache`, `beard`, `facialHairColor` |

La expresión y el movimiento de la cara (parpadeo, habla, emociones) **no** son de esta pestaña: ver [emociones.md](emociones.md).

## 2. Cómo funciona

### Cabeza (`headShapes.js`)
Superelipsoide con perfil de anchura `w(y)` definido por **5 puntos de control** (barbilla, mandíbula, pómulos, sienes, coronilla) interpolados con Catmull-Rom. `e = 1` es una esfera y `e → 0` una caja; cada forma tiene su propio intervalo `eRange` que recorre el deslizador «Redondeo». Valores de las 10 formas en [tipos_de_cabeza.md](tipos_de_cabeza.md).
- Malla de 120 anillos × 160 segmentos (~38 000 triángulos), repartidos por longitud de arco (`arcParam`) y con normales de pliegue a π/5.
- `surfaceZ(x, y)` tiene **fórmula cerrada**: ojos, cejas, boca, nariz, mejillas, bigote y barba se apoyan sobre ella y se recolocan solos al cambiar de forma. Cada avatar tiene la suya (viaja por el contexto `Style` de `Face.jsx`, no por una variable global).
- **Ajuste fino:** cuatro deslizadores (Barbilla, Mandíbula, Pómulos, Frente) modifican los cuatro primeros puntos de `w`; la coronilla no es editable.

### Sexo del rostro (`sexMorph.js`, clave `sex`)
Modifica el tipo de rasgo elegido en lugar de sustituirlo. Cabeza: perfil de anchura (mandíbula y barbilla más anchas en lo masculino, más estrechas en lo femenino) y redondeo. Cejas: más gruesas y rectas o más finas y arqueadas. Ojos: algo mayores en lo femenino. Nariz: ±10 %. Labios: más carnosos en lo femenino (+40 %). «Mujer» quita además bigote y barba. Son tendencias generales y se pueden ajustar a mano.

### Pelo (`hair.js`)
Sin pelo, corto, flequillo, largo, mohicano, voluminoso y coleta, más los peinados femeninos y los fijos *Tupé con mechón* y *Raya al medio con vuelos*.
- **Cascarón** (corto, flequillo, largo, voluminoso, coleta): la malla de la cabeza desplazada a lo largo de sus normales; el grosor depende de la altura respecto a una línea de nacimiento `HAIRLINE[estilo](f)` (f = 1 frente, 0 laterales, −1 nuca). Se hunde `DELTA` (0,025) en la piel y no usa `polygonOffset`, así la línea del pelo no tiene escalones.
- **Cortina** (largo): lámina colgante bajo el cascarón. **Mohicano**: cinta con púas por el meridiano. **Coleta**: cilindro cónico con goma.
- **Peinados femeninos** (marca `f: true` en `HAIRS`, aparte en la pestaña): *media melena*, *largo con flequillo*, *ondulado*, *moño*, *dos coletas* y *trenza* (cadena de 12 segmentos). Todos se adaptan a la forma de cabeza; probados en esfera, rectángulo, pirámide, ovalada y corazón.

### Peluquería paramétrica (peinado *Personalizado*)
`HAIR_CTRL` define ~21 parámetros —grosor y volumen de coronilla, línea de nacimiento (frente, sienes, nuca, patillas), raya (profundidad y posición), vuelos del flequillo (tamaño, alcance, altura, caída, curvatura, reparto izquierda/derecha) y melena (largo, apertura, ondulación)— guardados en `hairP` dentro del `.json` del avatar. Hay cinco puntos de partida (`HAIR_PRESETS`). Cualquier cambio activa el peinado.

### Rasgos (`parts.js` + `Face.jsx`)
Cada catálogo es una tabla de parámetros: añadir un tipo es añadir una entrada (skill `anadir-tipo-rasgo`).
- **Nariz** (`NOSES`): ninguna, normal, pequeña, aguileña, ancha, larga. Una sola malla: unión suave (`smax`) de cuatro elipsoides (puente, punta, dos alas) con la superficie de la cabeza como campo de alturas. En la interfaz van en dos pestañas: **Orgánicas** y **Pirámides** (`group: 'pyr'`; «Punta al frente» y «Punta arriba», de aristas vivas y sin fosas). Ajustes (`NOSE_CTRL`, `tweakNose`; estado `noseP`): tamaño, anchura, longitud, proyección y posición vertical para todos los tipos; punta, puente, alas, fosas y suavidad solo en las orgánicas.
- **Orejas** (`EARS`): ninguna, normales, pequeñas, grandes, de soplillo, puntiagudas. Pegadas al costado y giradas según la pendiente lateral (acotada a ±0,7 rad). Con pelo largo o voluminoso quedan tapadas.
- **Cejas** (`BROWS`): ninguna, naturales, gruesas, finas, arqueadas, rectas, angulosas, pobladas, monoceja.
- **Ojos** (`EYES`): normales, grandes, pequeños, rasgados, caídos, de gato, de cabra, anime, puntos. Color del iris independiente (desactivado en «puntos»).
- **Boca** (`MOUTHS`): ninguna, normal, finos, carnosos, ancha, pequeña, torcida, dentuda, puchero, línea, rectangular. Color de labios independiente. Los parámetros del tipo se suman a la pose, así que hablar y las emociones funcionan con cualquiera.
- **Bigote** (`MUSTACHES`): ninguno, lápiz, chevron, guía, morsa, Fu Manchú. Una cinta de 44 columnas × 3 filas que sigue `surfaceZ` a `+0,013`, sobre el labio superior (`mouthY + 0,058`). Parámetros: ancho, grosor, arco central, rizo (`curlAbs`) o caída (`droopAbs`) en los extremos.
- **Barba** (`BEARDS`): ninguna, rastrojo, perilla, corta, completa, vikinga. Campo de alturas de 42 × 50 sobre la parte baja de la cara: unión de elipses definidas respecto a la boca (`dcy`) con caída suave; `height` va de 0,010 (rastrojo) a 0,085 (vikinga). Color común con el bigote (`facialHairColor`).

## 3. Modelo de datos

Todas las claves de §1 están en `makeDefaults()` de `state/avatarState.js` y se guardan en el archivo de avatar (`SAVED_KEYS`); ver [archivo.md](../../transversal/archivo.md). Los archivos anteriores a `sex` cargan como neutros. **Regla de oro:** todo rasgo nuevo debe apoyarse en `surfaceZ` (la del contexto `Style`) para funcionar en todas las formas de cabeza.

## 4. Límites

- **Forma de cabeza:** el centro de la malla coincide con el origen solo medido en la esfera; en las demás se asume (ver [coordenadas.md](../../transversal/coordenadas.md) §8).
- **Pelo:** no cae con física ni se mueve; la trenza y las coletas son rígidas; el borde inferior de la cortina es irregular. Los vuelos de la peluquería son cadenas de elipsoides (sin rizos) y con pelo negro apenas se distinguen del casco.
- **Nariz:** campo de alturas (sin voladizo bajo la punta), malla de 72×96 con bordes algo escalonados en las pirámides; las pirámides no se han probado en todas las formas de cabeza.
- **Barba y bigote:** son estáticos (no acompañan a la boca al hablar o sonreír) y solo se han revisado a mano en unas pocas formas de cabeza.
- **Sexo:** no cambia las orejas, la frente ni el peinado, y los coeficientes son estimaciones a afinar.
- **Aleatorio** (botones Típico / Variado / Libre de Avatares → Reparto): ver [lienzo.md](../../transversal/lienzo.md); no toca la barba, el bigote ni el cuerpo.

## 5. Pendiente

- Probar todos los rasgos en las 10 formas con pelos oscuros y pieles claras (criterio visual de A1).
- Más formas de cabeza (propuestas en [tipos_de_cabeza.md](tipos_de_cabeza.md)); FLAME sustituirá a la cabeza paramétrica a largo plazo ([proyecto_flame.md](../../transversal/proyecto_flame.md)).
