# Face3D · Tipos de cabeza

Archivo de referencia: `src/headShapes.js`. Los valores de este documento son los del código (revisados contra él).

---

## 1. Modelo matemático

Toda cabeza es una **superelipsoide con perfil de anchura**:

```
x = a · w(y) · c(φ)^e · c(θ)^e
y = b · s(φ)^e
z = d · w(y) · c(φ)^e · s(θ)^e
```

con `c = cos`, `s = sin` (con signo, elevados en valor absoluto), φ ∈ [−π/2, π/2] (latitud) y θ ∈ [0, 2π) (longitud).

| Símbolo | Significado |
|---|---|
| `a`, `b`, `d` | Semiejes: ancho (x), alto (y), fondo (z) |
| `e` | Exponente. `e = 1` es un elipsoide; `e → 0` tiende a una caja de aristas vivas |
| `w(y)` | Perfil de anchura según la altura (ver 1.1) |

### 1.1 Perfil de anchura `w(y)`

Cinco puntos de control en `y/b = −1, −0.5, 0, 0.5, 1` interpolados con **Catmull-Rom** (mínimo 0.01):

| Índice | y/b | Zona | Slider de «Ajuste fino» |
|---|---|---|---|
| `w[0]` | −1 | barbilla | Barbilla |
| `w[1]` | −0.5 | mandíbula | Mandíbula |
| `w[2]` | 0 | pómulos | Pómulos |
| `w[3]` | 0.5 | sienes / frente | Frente |
| `w[4]` | 1 | coronilla | — (no editable) |

Los sliders (rango 0.08–1.4) sobrescriben `w[0..3]` sin tocar la forma elegida; al cambiar de forma se restaura el perfil del preset (`getShapeW`).

### 1.2 Exponente

El deslizador «Redondeo» `r ∈ [0, 1]` recorre el intervalo `eRange` de cada forma:

```
e = lerp(eMin, eMax, r)        (la esfera ignora r y usa e = 1)
```

`eRange` por defecto: `[0.18, 0.75]`. Cada forma puede definir el suyo para que todo el recorrido del slider sea útil (cajas: valores bajos; formas orgánicas: valores altos).

### 1.3 Superficie frontal

Semianchura de la sección a la altura y (plano z = 0):

```
halfWidth(y) = a · w(y) · c(y),     c(y) = (sqrt(1 − (|y/b|)^(2/e)))^e
```

Profundidad (forma cerrada; ojos, cejas, boca, nariz y mejillas se apoyan sobre ella):

```
X = |x| / (a · w · c)
surfaceZ(x, y) = d · w · c · (1 − X^(2/e))^(e/2)
```

### 1.4 Malla

120 anillos × 160 segmentos (~38 000 triángulos). Los vértices se reparten por **longitud de arco** (`arcParam`, 8000 muestras) y no por ángulo, para que las caras planas de las formas de caja no queden vacías ni las esquinas saturadas. Normales con ángulo de pliegue π/5 (`toCreasedNormals`): caras planas y aristas redondeadas suaves.

---

## 2. Formas implementadas (10)

Color de piel por defecto `#e8b494`. «e por defecto» es el exponente con el redondeo por defecto de la forma.

| id | Etiqueta | a | b | d | `w[0..4]` | `eRange` | Redondeo por defecto | e por defecto |
|---|---|---|---|---|---|---|---|---|
| `sphere` | Esfera | 0.96 | 0.96 | 0.96 | 1, 1, 1, 1, 1 | e = 1 fijo | 0.35 (slider desactivado) | 1 |
| `box` | Rectángulo | 0.78 | 1.00 | 0.80 | 1, 1, 1, 1, 1 | [0.18, 0.75] | 0.35 | 0.38 |
| `pyramid` | Pirámide invertida | 1.00 | 1.00 | 0.90 | 0.22, 0.415, 0.61, 0.805, 1.0 | [0.18, 0.75] | 0.35 | 0.38 |
| `oval` | Ovalada | 0.90 | 1.08 | 0.88 | 0.72, 0.88, 1, 0.96, 0.76 | [0.60, 1.00] | 0.80 | 0.92 |
| `pear` | Pera | 1.00 | 1.00 | 0.88 | 0.95, 1, 0.88, 0.70, 0.52 | [0.18, 0.75] | 0.55 | 0.49 |
| `diamond` | Rombo | 1.00 | 1.00 | 0.88 | 0.35, 0.74, 1, 0.76, 0.42 | [0.18, 0.75] | 0.55 | 0.49 |
| `heart` | Corazón | 1.00 | 1.00 | 0.88 | 0.20, 0.50, 0.84, 1.02, 0.90 | [0.18, 0.75] | 0.60 | 0.52 |
| `square` | Mandíbula cuadrada | 0.88 | 1.00 | 0.85 | 1.0, 1.0, 0.95, 0.90, 0.82 | [0.13, 0.42] | 0.25 | 0.20 |
| `cylinder` | Cilindro | 0.73 | 1.10 | 0.76 | 0.90, 0.95, 1, 0.98, 0.88 | [0.10, 0.30] | 0.15 | 0.13 |
| `alien` | Alien | 0.95 | 1.15 | 0.90 | 0.12, 0.28, 0.68, 1.08, 1.38 | [0.65, 1.00] | 0.80 | 0.93 |

Notas por forma:
- **Esfera:** cabeza de la versión original.
- **Pirámide:** `w` crece linealmente de 22 % en la barbilla a 100 % en la coronilla; pendiente lateral de unos 21°.
- **Mandíbula cuadrada:** pediría un `e(y)` variable (cráneo redondo, mandíbula en caja), pero eso rompería la fórmula cerrada de `surfaceZ`. Se aproxima con un `e` fijo bajo: la silueta cuadra, el perfil frontal menos.
- **Alien:** `w[4] = 1.38` (cráneo más ancho que los demás); el aleatorio le da poco peso (0.3).

---

## 3. Colocación de los rasgos según la forma

Reglas de `features` en `makeHead` (el pelo se adapta solo, porque desplaza la malla de la cabeza a lo largo de sus normales):

| Rasgo | Regla |
|---|---|
| Ojos | y = 0.02; x = ± min(0.30, 0.5 · halfWidth(0.02)) |
| Cejas | y = 0.30; misma x que los ojos |
| Mejillas | y = −0.22; x = ± min(0.48, 0.66 · halfWidth(−0.22)) |
| Boca | y = −0.46; semianchura = min(0.25, 0.55 · halfWidth(−0.46)) |
| Nariz | y = −0.20; centrada |
| Orejas | y = −0.08, z = −0.04; x = ± halfWidth(−0.08); giro en z = −lado · atan(pendiente lateral), **acotado a ±0.7 rad** (necesario en rombo y alien, donde el perfil cambia de signo) |
| Cuello | radio 0.20 |

La barbilla (`bottom`) es `−b`.

---

## 4. Límites conocidos

- Con `w[0]` muy pequeño (corazón, rombo, alien) la boca y las mejillas quedan acotadas por `halfWidth`; conviene revisar nariz y orejas visualmente tras cambiar los perfiles.
- `e` único para toda la cabeza: no hay mandíbula angulosa con cráneo redondo (ver *Mandíbula cuadrada*).
- Los sliders de ajuste fino permiten perfiles extremos (0.08–1.4) con los que algunos rasgos pueden quedar mal colocados.

## 5. Ideas pendientes (no implementadas)

- `e(y)` variable con la altura (requiere integrar `surfaceZ` numéricamente o con una tabla).
- Hexágono o mandíbula con ángulos marcados (perfil con vértices).
- Mentón o pómulos marcados (deformaciones locales) y perfil de profundidad independiente del de anchura.
- Ajuste automático de ceja/ojo en formas con la frente más estrecha que la mandíbula (pera).
