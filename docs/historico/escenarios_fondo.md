# Spec — Escenarios de fondo

> **Superada (2026-11-29).** Se separó en dos conceptos: **escenario** (`STAGES`, el espacio 3D; hoy solo «Suelo») y **fondo** (`BACKDROPS`: Oscuro, Estudio, Gris suave, Color libre, Transparente, Paramétrico). Se eliminaron los HDR (Atardecer, Amanecer, Ciudad, Bosque, Noche) y la imagen de fondo, junto con `EnvBoundary` y la dependencia de red. Lo que sigue es histórico; el estado actual está en el README y en [coordenadas.md](../transversal/coordenadas.md).

> **Estado: implementado (2026-11-28) con una variante.** `src/SceneBackground.jsx` ya existe. Diferencias con lo escrito abajo: (1) los fondos `color`/`gradient` los pinta el **CSS de `.stage`** con el canvas transparente, en vez de `<Backdrop>` + shader (más simple y sin z-fighting); (2) `dark` conserva el degradado radial original; (3) se añadieron tres escenarios libres: **Color libre**, **Imagen** (archivo local, `URL.createObjectURL`) y **Transparente** (damero); (4) si el HDR no carga (sin internet) un `EnvBoundary` deja el fondo vacío en vez de romper la app. La interfaz es una pestaña «Escenario» en la barra izquierda, al mismo nivel que «Avatar». **Línea evolutiva:** [fondos_parametricos.md](../derecha/mundo/fondos_parametricos.md) (fondos generados por código con parámetros; absorberá a estos). Pendiente: verificación visual de los 8 presets y alojar los HDR en `/public/hdri/`.

**Criterio de aceptación:** el usuario selecciona un escenario desde el sidebar y el fondo + iluminación del canvas cambian en tiempo real sin recargar la página.

---

## 1. Tipos de escenario

| Tipo | Tecnología | Descripción |
|---|---|---|
| `color` | `<Backdrop>` drei + color sólido | ciclorama de color plano (efecto foto) |
| `gradient` | `<Backdrop>` drei + shaderMaterial | ciclorama con degradado vertical |
| `env` | `<Environment preset>` drei | HDR que afecta fondo e iluminación |

---

## 2. Presets

| id | Tipo | Label | Color/Preset | Luces ajustadas |
|---|---|---|---|---|
| `dark` | `color` | Oscuro | `#12151c` | actuales (default) |
| `studio` | `color` | Estudio | `#e8e8e8` | hemisfera reducida, directional suave |
| `softgray` | `gradient` | Gris suave | `#c0c4cc` → `#e8e8ed` | hemisfera clara |
| `sunset` | `env` | Atardecer | `'sunset'` | env solo |
| `dawn` | `env` | Amanecer | `'dawn'` | env solo |
| `city` | `env` | Ciudad | `'city'` | env solo |
| `forest` | `env` | Bosque | `'forest'` | env solo |
| `night` | `env` | Noche | `'night'` | env + directional tenue |

Escenario `dark` es el default (reproduce el comportamiento actual).

---

## 3. Componente `<SceneBackground>`

Archivo: `src/SceneBackground.jsx`

```jsx
<SceneBackground scenario="studio" />
```

Renderiza internamente según el tipo del preset:

```
tipo 'color'    → <Backdrop> + <color attach="background" args={[hex]} />
tipo 'gradient' → <Backdrop> con ShaderMaterial de dos colores
tipo 'env'      → <Environment preset={id} background />
                  + <color attach="background" /> eliminado
```

Cuando el tipo es `env`, el componente suprime las luces propias del canvas (las reemplaza el HDR). Para los tipos `color` y `gradient` las luces actuales se mantienen con la intensidad del preset.

---

## 4. Luces por tipo

Los escenarios `color` y `gradient` siguen usando las luces explícitas de `App.jsx`. El preset define un multiplicador de intensidad:

| Escenario | `hemi` mult | `dir1` mult | `dir2` mult |
|---|---|---|---|
| `dark` (default) | 1.0 | 1.0 | 1.0 |
| `studio` | 0.6 | 0.8 | 0.6 |
| `softgray` | 0.7 | 0.9 | 0.7 |

Los escenarios `env` reciben `intensidad` 0 en las luces explícitas (el HDR ilumina solo).

---

## 5. Parámetros en App.jsx

| Estado | Tipo | Default |
|---|---|---|
| `scenario` | string (id) | `'dark'` |

Un solo estado. Toda la lógica de tipo/colores/luces vive en `SceneBackground.jsx` y en la tabla de presets.

---

## 6. Archivos

### Nuevos
```
src/SceneBackground.jsx    ← componente + tabla de presets
```

### Modificados

| Archivo | Cambio |
|---|---|
| `App.jsx` | estado `scenario`; `<SceneBackground>` dentro del `<Canvas>`; sección "Escenario" en sidebar izquierda con chips; pasar multiplicadores de luz |
| `styles.css` | quitar `background` del `.stage` (el canvas toma el control) |
| `headShapes.js` | sin cambios |
| `Face.jsx` | sin cambios |

---

## 7. UI

Pestaña **Escenario** en la barra izquierda, al mismo nivel que la pestaña **Avatar** (no es una sección dentro de ella), chips con los 8 presets. Sin sliders adicionales en MVP.

---

## 8. Carga de HDR

Los presets `env` usan los HDR públicos de `@react-three/drei` (servidos desde `cdn.pmnd.rs`). No requieren ningún archivo local. Se cargan bajo demanda la primera vez que se selecciona el preset; en cargas posteriores el navegador los cachea.

En producción: opción de alojarlos en `/public/hdri/` para evitar dependencia del CDN externo.

---

## 9. Criterios de aceptación visual

1. Cambiar de `dark` a `studio` hace el fondo blanco y la cara se ve bien iluminada.
2. Cambiar a `sunset` muestra el HDR dorado de fondo e ilumina la cara con tonos cálidos.
3. Volver a `dark` restaura exactamente el aspecto original.
4. El cambio es instantáneo (sin flash ni parpadeo).
5. No hay z-fighting entre el `<Backdrop>` y el suelo del canvas.
