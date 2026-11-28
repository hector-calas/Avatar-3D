# Spec — Cuerpo Paramétrico (MVP)

> **Estado: pendiente (no implementado).** No existe `src/Body.jsx`. Hoy `Face.jsx` dibuja un cuello provisional (`cylinderGeometry` de radio `features.neckRadius`, 1.2 de alto, en y = −1.5, color de piel ×0.88) y unos hombros/camisa provisionales (esfera escalada `[1.35, 0.55, 0.65]` en y = −2.35, color fijo `#3a4a70`) sin parámetros. `Body.jsx` los sustituiría. La cámara es fija (`position [0, −0.1, 6.6]`, fov 34, target `[0, −0.45, 0]`) y no hay vista «Busto».

**Criterio de aceptación:** el avatar muestra cuello + hombros + torso (vista busto), con ropa de color sólido opcional, coherente visualmente con la cabeza paramétrica existente en las 10 formas de cabeza (`neckRadius` es 0.2 en todas y `bottom = −b`).

---

## 1. Geometría

### 1.1 Cuello

`CylinderGeometry` que conecta el `bottom` de la cabeza con la cima de los hombros.

| Campo | Valor |
|---|---|
| `radiusTop` | `features.neckRadius` (0.2 por defecto) |
| `radiusBottom` | `neckRadius × 1.15` |
| `height` | `neckLen` |
| `radialSegments` | 32 |
| Posición Y (centro) | `bottom − neckLen / 2` |
| Color | `skin` |

### 1.2 Hombros y torso

`LatheGeometry` — superficie de revolución alrededor del eje Y generada desde 6 puntos de perfil.

Origen del perfil: base del cuello (`y = bottom − neckLen`).

| Punto | radio X | Δy desde origen | Descripción |
|---|---|---|---|
| 0 | `neckR × 1.15` | 0 | unión con cuello |
| 1 | `shoulderW` | −0.08 | inicio hombro |
| 2 | `shoulderW` | −0.20 | cima hombro |
| 3 | `shoulderW × 0.93` | −0.32 | caída hombro |
| 4 | `torsoW` | `−torsoLen × 0.5` | pecho |
| 5 | `torsoW × 0.88` | `−torsoLen` | cintura (corte inferior) |

`torsoW` = `neckRadius × 1.4 + bodyType × 0.38`

Segments: 32 azimutales, 1 por segmento de perfil (5 segmentos).

### 1.3 Ropa (capa exterior)

Mismo perfil que el torso pero:
- Radio × 1.02 (offset de superficie, evita z-fighting)
- Solo puntos 2–5 (cubre torso desde la cima del hombro hacia abajo; el cuello queda al descubierto)
- Color: `clothingColor`
- Visible solo cuando `clothingType !== 'none'`

---

## 2. Parámetros

| Parámetro | Rango | Default | Descripción |
|---|---|---|---|
| `shoulderW` | 0.45–1.10 | 0.75 | anchura máxima de hombros |
| `torsoLen` | 0.50–1.30 | 0.85 | longitud visible desde hombros |
| `bodyType` | 0.0–1.0 | 0.40 | delgado → ancho (afecta `torsoW`) |
| `neckLen` | 0.10–0.35 | 0.22 | longitud del cuello |
| `clothingType` | enum | `'shirt'` | `none` / `shirt` |
| `clothingColor` | color | `'#2a4a7f'` | color sólido de la ropa |

---

## 3. Archivos

### Nuevos
```
src/Body.jsx     ← componente <Body> (cuello + torso + ropa)
```

### Modificados

| Archivo | Cambio |
|---|---|
| `Face.jsx` | añadir `<Body>` debajo de la cabeza; recibe `bottom`, `features.neckRadius`, props de body |
| `App.jsx` | estado para los 6 parámetros; sección "Cuerpo" en sidebar izquierda con sliders y chip de ropa |
| `headShapes.js` | sin cambios (`bottom` y `features.neckRadius` ya existen) |
| `styles.css` | sin cambios |

### Interfaz del componente

```jsx
<Body
  bottom={bottom}           // número: y de la barbilla (de makeHead)
  neckRadius={0.2}          // de features.neckRadius
  skin="#e8b494"
  shoulderW={0.75}
  torsoLen={0.85}
  bodyType={0.4}
  neckLen={0.22}
  clothingType="shirt"
  clothingColor="#2a4a7f"
/>
```

---

## 4. Cámara

| Vista | position | fov | target |
|---|---|---|---|
| Cara (actual) | `[0, −0.1, 6.6]` | 34 | `[0, −0.45, 0]` |
| Busto (con cuerpo) | `[0, −0.5, 8.5]` | 36 | `[0, −1.1, 0]` |

Toggle automático: si `clothingType !== 'none'` o si el usuario activa el cuerpo → vista Busto. El usuario puede volver a "Cara" manualmente.

---

## 5. Integración con emociones

Sin cambios en esta fase. Los 15 parámetros de pose controlan únicamente la cabeza. El cuerpo es estático.

Parámetro futuro (fuera de MVP): `shoulderTilt` como parte del vector de pose para encogerse de hombros, inclinarse, etc.

---

## 6. Criterios de aceptación visual

1. El cuello conecta sin hueco ni intersección con la barbilla de las 10 formas de cabeza.
2. Los hombros se ven proporcionados en vista busto.
3. `bodyType` 0 → 1 produce diferencia perceptible de anchura.
4. La ropa no produce z-fighting con el torso.
5. `clothingType = 'none'` muestra el torso en color piel sin capa adicional.
