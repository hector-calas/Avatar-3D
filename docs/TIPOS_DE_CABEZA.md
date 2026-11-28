# Face3D · Definición de los tipos de cabeza

Proyecto `face3d_shapes`. Archivo de referencia: `src/headShapes.js`.

Este documento tiene dos partes:

1. **Implementados** (sección 2): esfera, rectángulo y pirámide invertida. Los valores son los del código.
2. **Propuestos** (sección 4): ovalada, pera, rombo, corazón, mandíbula cuadrada, cilindro y alien. **No están implementados ni probados.** Sus números son un punto de partida a ajustar mirando la malla.

---

## 1. Modelo matemático

Toda cabeza es una **superelipsoide con estrechamiento**:

```
x = a · w(y) · c(φ)^e · c(θ)^e
y = b · s(φ)^e
z = d · w(y) · c(φ)^e · s(θ)^e
```

con `c = cos`, `s = sin` (con signo, elevados en valor absoluto), φ ∈ [−π/2, π/2] (latitud) y θ ∈ [0, 2π) (longitud).

| Símbolo | Significado |
|---|---|
| `a`, `b`, `d` | Semiejes: ancho (x), alto (y), fondo (z) |
| `e` | Exponente de la superelipsoide. `e = 1` es un elipsoide; `e → 0` tiende a una caja de aristas vivas |
| `w(y)` | Perfil de anchura según la altura. `w = 1` en las formas no estrechadas |

**Exponente.** En las formas con aristas redondeadas se controla con el deslizador "Redondeo" `r ∈ [0, 1]`:

```
e = lerp(0.18, 0.75, r)        (la esfera ignora r y usa e = 1)
```

Valor por defecto `r = 0.35` → `e ≈ 0.38`.

**Semianchura de la sección a la altura y** (plano z = 0):

```
halfWidth(y) = a · w(y) · c(y),     c(y) = (sqrt(1 − (|y/b|)^(2/e)))^e
```

**Profundidad de la superficie frontal** (forma cerrada; ojos, cejas, boca, nariz y mejillas se apoyan sobre ella):

```
X = |x| / (a · w · c)
surfaceZ(x, y) = d · w · c · (1 − X^(2/e))^(e/2)
```

**Malla.** 120 anillos × 160 segmentos. Los vértices se reparten por longitud de arco (no por ángulo) para que las caras planas de las formas de caja no queden vacías y las esquinas no se saturen. Normales con ángulo de pliegue π/5: caras planas y aristas suavemente redondeadas.

---

## 2. Tipos implementados

Todos usan `rounding` (salvo la esfera) y el color de piel `#e8b494` por defecto.

### 2.1 Esfera (`sphere`)

| Parámetro | Valor |
|---|---|
| a, b, d | 0.96, 0.96, 0.96 |
| taper | 1 (sin estrechamiento) |
| e | 1 (fijo) |
| w(y) | 1 |

Cabeza de la versión original. El deslizador de redondeo está desactivado.

### 2.2 Rectángulo (`box`)

| Parámetro | Valor |
|---|---|
| a, b, d | 0.78, 1.00, 0.80 |
| taper | 1 |
| e | lerp(0.18, 0.75, r) |
| w(y) | 1 |

Caja más alta que ancha. Con r bajo las aristas son casi vivas; con r alto se acerca a un óvalo.

### 2.3 Pirámide invertida (`pyramid`)

| Parámetro | Valor |
|---|---|
| a, b, d | 1.00, 1.00, 0.90 |
| taper | 0.22 |
| e | lerp(0.18, 0.75, r) |
| w(y) | lerp(taper, 1, (y + b) / (2b)) |

La anchura crece linealmente desde `taper · a` en la barbilla (22 %) hasta `a` en la coronilla. El costado tiene una pendiente de unos 21°; las orejas se inclinan para seguirla.

---

## 3. Colocación de los rasgos según la forma

Los rasgos se adaptan a la forma con estas reglas (`features` en `makeHead`):

| Rasgo | Regla |
|---|---|
| Ojos | y = 0.02; x = ± min(0.30, 0.5 · halfWidth(0.02)) |
| Cejas | y = 0.30; misma x que los ojos |
| Mejillas | y = −0.22; x = ± min(0.50, 0.66 · halfWidth(−0.22)) |
| Boca | y = −0.46; semianchura = min(0.25, 0.55 · halfWidth(−0.46)) |
| Nariz | y = −0.20; centrada |
| Orejas | y = −0.08; x = ± halfWidth(−0.08); giro en z según la pendiente lateral |
| Cuello | radio 0.20 |

El pelo se adapta a cualquier forma porque se construye como una malla desplazada a lo largo de las normales de la cabeza (`hair.js`).

---

## 4. Tipos propuestos (no implementados)

### 4.1 Generalización necesaria

Para añadirlos hay que sustituir la fórmula lineal de la pirámide por un **perfil de anchura de cinco puntos de control**, interpolados con una curva suave (Catmull-Rom o smoothstep):

```
w(y) = interp( [ y/b = −1, −0.5, 0, 0.5, 1 ] → [ w₀, w₁, w₂, w₃, w₄ ] )
```

(−1 = barbilla, +1 = coronilla). Con eso cada forma pasa a ser una tabla de números, como ya ocurre con nariz, ojos, cejas y boca. Además, tres deslizadores permitirían ajustar cualquier forma: **anchura de frente** (w₃), **anchura de mandíbula** (w₁) y **altura de pómulos** (posición del máximo de w).

### 4.2 Valores iniciales sugeridos

Son puntos de partida estimados, no medidos sobre la malla.

| Forma | a | b | d | e (r = 0.35) | w₀ | w₁ | w₂ | w₃ | w₄ | Carácter |
|---|---|---|---|---|---|---|---|---|---|---|
| Ovalada / huevo | 0.85 | 1.10 | 0.85 | ≈ 0.75 (redondeada) | 0.50 | 0.88 | 1.00 | 0.98 | 0.70 | Cara "normal", algo más ancha arriba |
| Pera | 0.95 | 1.00 | 0.88 | ≈ 0.55 | 0.90 | 1.00 | 0.85 | 0.65 | 0.45 | Frente estrecha, mandíbula ancha |
| Rombo | 0.95 | 1.05 | 0.85 | ≈ 0.55 | 0.30 | 0.75 | 1.00 | 0.75 | 0.30 | Máximo en los pómulos |
| Corazón | 1.00 | 1.00 | 0.88 | ≈ 0.55 | 0.15 | 0.55 | 0.95 | 1.00 | 0.85 | Frente ancha, barbilla en punta |
| Mandíbula cuadrada | 0.85 | 1.00 | 0.85 | variable (ver nota) | 0.95 | 0.98 | 0.95 | 0.90 | 0.80 | Cráneo redondo, mandíbula en caja |
| Cilindro / alargada | 0.62 | 1.15 | 0.62 | ≈ 0.38 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | Rectángulo estrecho y muy alto |
| Alien | 1.00 | 1.10 | 0.90 | ≈ 0.75 | 0.12 | 0.40 | 0.85 | 1.00 | 0.95 | Cráneo enorme, barbilla diminuta |

**Nota sobre la mandíbula cuadrada.** Pide una parte superior redondeada (e ≈ 0.75–1) y una inferior en caja (e ≈ 0.25). El modelo actual tiene un único `e` para toda la cabeza, así que habría que hacerlo **variable con la altura**, `e(y)`. Es el único cambio que toca la fórmula de `surfaceZ`, que dejaría de ser exacta (habría que integrarla numéricamente o con una tabla).

### 4.3 Efectos previsibles sobre los rasgos

- Con w₀ muy pequeño (corazón, rombo, alien) la boca puede quedar demasiado ancha para la barbilla. La regla `min(0.25, 0.55 · halfWidth(−0.46))` ya la acota, pero habrá que revisar nariz y mejillas.
- En formas con la frente más estrecha que la mandíbula (pera) conviene bajar la altura de las cejas y acercar los ojos.
- Las orejas siguen la pendiente lateral con `atan(Δhalfwidth / Δy)`; con perfiles que cambian de signo (rombo) el ángulo puede invertirse y hay que limitarlo.

### 4.4 Con más trabajo

Hexágono o mandíbula con ángulos marcados (perfil con vértices, no curvas suaves), mentón o pómulos marcados (deformaciones locales sobre la malla) y perfil de profundidad independiente del de anchura (cabeza triangular de lado).
