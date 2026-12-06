# Spec — Emociones (pestaña **Emociones**, grupo Avatar, barra izquierda)

> **Estado: hecho (2026-12-06).** Pestaña `emociones` · panel `panels/EmotionsPanel.jsx` (+ `EmotionFile.jsx`) · datos en `emotions.js` y `reactions.js` · estado en `state/useEmotions.js` (la expresión de cada avatar) y `state/useReactionPlayer.js` · simulación en `Face.jsx` (`useFaceSimulation`) · formato en `state/emotionFile.js`. Esta spec reúne lo que antes estaba solo en el README.

**Criterio de aceptación:** el usuario elige una emoción y su intensidad (hasta exagerarla), ajusta a mano cualquiera de los 15 parámetros de la cara, lanza una reacción con voz simulada, y guarda y carga la expresión como archivo; cada avatar del reparto tiene su propia expresión.

## 1. Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Emociones** | Las 10 emociones (Neutral, Alegría, Tristeza, Enfado, Sorpresa, Miedo, Asco, Desprecio, Pensativo, Vergüenza), deslizador **Intensidad** (0–140 %) y «Guardar» para añadir una emoción propia a la lista |
| **Reacciones** | Buena noticia, Mala noticia, Algo te molesta, Confusión, Situación incómoda, Chiste malo, y el interruptor **Hablando** |
| **Control directo** | Los 15 parámetros, agrupados en Ojos, Cejas, Boca, Piel y Cabeza y mirada (§2) |
| **JSON de la pose** | «Ver pose actual» y «Aplicar» un JSON pegado |

Guardar y cargar la expresión como archivo está en el menú **☰ Archivo → Emoción**.

## 2. Cómo funciona

- **15 parámetros** (`PARAM_DEFS` en `emotions.js`, con rangos), en 5 grupos:
  - Ojos: apertura de párpados, entrecerrar (mejillas), pupila (dilatación).
  - Cejas: altura, inclinación (+ triste / − enfado).
  - Boca: sonrisa (− ceño), asimetría (mueca), apertura, anchura.
  - Piel: rubor.
  - Cabeza y mirada: cabeceo (+ abajo), giro lateral, inclinación lateral, mirada horizontal, mirada vertical.
- **Emoción** = pose con nombre con solo los parámetros que difieren de `NEUTRAL`. `emotionPose(e, k)` interpola desde neutral; `k > 1` exagera (intensidad 0–140 %).
- **Pose manual:** con una emoción activa, mover un deslizador pasa a «Pose manual».
- **Reacción** = secuencia `{ emotion, intensity?, hold, speak? }` que reproduce `useReactionPlayer` (uno por avatar).
- **Simulación facial** (`Face.jsx → useFaceSimulation`): la pose objetivo se suaviza con un muelle exponencial (`1 − e^(−9·dt)`) y se añaden parpadeo aleatorio (cada 1,8–5,8 s), habla simulada (`speaking`: abre y cierra la boca sin relación con ningún audio), respiración (escala ±0,3 %) y micro-movimientos de cabeza. La **cabeza** (giro, cabeceo, inclinación) se suma además a lo que pone la pestaña Posturas ([posturas.md](posturas.md)).
- **Emociones propias:** «Guardar» sigue almacenando en `localStorage` (clave `face3d.customEmotions`), no en archivo (única excepción a la regla de no usar `localStorage` para datos del usuario: se pierde al cambiar de puerto de Vite).
- **Por avatar:** la expresión es parte del estado de cada elemento del reparto (`emo`); cambiar de avatar la restaura ([avatares.md](../elenco/avatares.md)). Un paso de una secuencia puede llevar la emoción ([secuencias.md](../../derecha/produccion/secuencias.md)) y el guion tiene `avatar.face` ([guion.md](../../derecha/produccion/guion.md)).

## 3. Modelo de datos

Archivo de emoción: `{ v: 1, type: 'emotion', name, pose: { 15 parámetros } }`. Solo se aceptan los 15 conocidos; los fuera de rango se recortan (`sanitizePose`). Detalle y los demás formatos en [archivo.md](../../transversal/archivo.md).

## 4. Límites

- Las emociones propias de la lista no van en un archivo.
- La boca solo abre y cierra al «hablar»: no hay visemes ni sincronía con un audio (llegará con la voz, ver [produccion_de_video.md](../../derecha/produccion/produccion_de_video.md)).
- Las emociones tampoco mueven el cuerpo: eso es de las posturas.
- Los parámetros de la boca se suman a los del tipo de boca elegido, así que con tipos extremos (dentuda, torcida) algunas emociones se ven exageradas.

## 5. Pendiente

- Voz y visemes (línea P del [roadmap](../../ROADMAP.md)).
- Pasar las emociones propias a archivo o a la biblioteca.
