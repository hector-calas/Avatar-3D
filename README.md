# Face3D · formas de cabeza

Cara 3D con emociones paramétricas (React + Vite + three.js) cuya cabeza se puede elegir entre **esfera**, **rectángulo** y **pirámide invertida**, con redondeo de aristas y color de piel ajustables.

```bash
npm install
npm run dev        # desarrollo
npm run build      # build normal (dist/)
SINGLE=1 npm run build   # un único index.html
```

## Cómo funciona
- `src/headShapes.js` genera la cabeza como una **superelipsoide**: `e = 1` es una esfera y `e → 0` una caja de aristas vivas. La pirámide invertida añade un estrechamiento lineal hacia la base. El control «Redondeo» mueve `e` en las formas no esféricas.
- La superficie frontal `surfaceZ(x, y)` tiene **fórmula cerrada**: ojos, cejas, boca y rubor se apoyan sobre ella y se recolocan solos al cambiar de forma. Los tamaños de boca, rubor y la separación de los ojos se adaptan a la anchura de cada forma a esa altura.
- Normales con ángulo de pliegue (30°): las caras planas se ven planas y las aristas redondeadas, suaves.
- El resto (15 parámetros de pose, emociones, reacciones, parpadeo, habla) es el mismo sistema que la versión con cabeza fotográfica: `src/emotions.js`, `src/reactions.js`.

## Añadir una forma
En `headShapes.js`: una entrada en `SHAPES`, sus dimensiones en `DIM` y, si hace falta, otra función `widthAt(y)` que module la anchura según la altura.

## Cortes de pelo (`src/hair.js`)

Opciones: sin pelo, corto, flequillo, largo, mohicano, voluminoso (afro) y coleta, con selector de color.

- **Casco** (corto, flequillo, largo, afro, coleta): una malla desplazada a lo largo de las normales suaves de la cabeza. El grosor depende de la altura respecto a una línea de nacimiento `hairline(f)` (f = 1 frente, 0 laterales, −1 nuca), por lo que se adapta a esfera, rectángulo y pirámide.
- **Cortina** (largo): tira colgante que sale del casco hasta pasados los hombros.
- **Mohicano**: cinta con púas a lo largo del meridiano. **Coleta**: cilindro cónico con goma.
- Técnica clave: el casco se hunde `DELTA` dentro de la piel y no usa `polygonOffset`; así la línea del pelo queda limpia, sin escalones.
- Los vértices de la cabeza se reparten por longitud de arco (`arcParam` en `headShapes.js`), para que las formas de caja no tengan caras vacías ni esquinas saturadas.

## Nariz y orejas

Catálogo en `src/parts.js`: narices (normal, pequeña, aguileña, ancha, larga) y orejas (normales, pequeñas, grandes, de soplillo, puntiagudas), más la opción de no ponerlas. Cada tipo es una tabla de parámetros; para añadir uno basta con una entrada nueva. `Nose` y `Ear` en `Face.jsx` los colocan. La nariz es una sola malla: unión suave (máximo polinómico, `smax`) de cuatro elipsoides —puente, punta y dos alas— y de la superficie de la cabeza, evaluada como campo de alturas z(x, y); el parámetro `k` de cada tipo controla cuánto se funden. Limitación: al ser un campo de alturas no hay voladizo bajo la punta. Las orejas pegadas al costado (`halfWidth`), inclinadas según la pendiente lateral en la pirámide. Con pelo largo o voluminoso las orejas quedan tapadas.

## Cejas

Catálogo `BROWS` en `src/parts.js`: naturales, gruesas, finas, arqueadas, rectas, angulosas, pobladas, monoceja y sin cejas. Cada tipo son multiplicadores sobre la ceja base (`len`, `T`, `arch`), la posición del punto más alto (`peak`), el afilado (`taper`), la irregularidad de los bordes (`jitter`), el arco en pico (`angular`) y la prolongación hasta el centro (`join`). `makeBrowGeometry` en `Face.jsx` construye la forma; las emociones siguen moviendo las cejas igual con cualquier tipo.

## Ojos

Catálogo `EYES` en `src/parts.js`: normales, grandes, pequeños, rasgados, caídos, de gato (pupila vertical), de cabra (pupila horizontal), anime y puntos. Parámetros: tamaño del globo (`size`), radio del iris (`iris`), aplastado vertical (`sy`), inclinación del eje (`tilt`), forma de pupila (`pupil`) y globo oscuro sin iris (`bead`). El color del iris es independiente del tipo (selector en la interfaz). Los párpados y las emociones funcionan igual con cualquier tipo.

## Boca

Catálogo `MOUTHS` en `src/parts.js`: normal, finos, carnosos, ancha, pequeña, torcida, dentuda, puchero, línea, rectangular y sin boca. Parámetros: anchura (`w`), grosor de cada labio (`tu`, `tl`), perfil de las comisuras (`sh`), sonrisa fija (`bias`), torcido fijo (`skew`), abertura mínima en reposo (`minGap`) y alto de los dientes (`teeth`). Se suman a la pose, de modo que hablar y las emociones siguen funcionando con cualquier tipo. El color de los labios es independiente.
