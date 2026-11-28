# Avatar 3D paramétrico con FLAME — plan del proyecto (Camino 1)

> **Estado: plan, sin código.** No existe `pipeline/`. Las referencias a fotos, recortes y `landmarks.json` provienen de una versión anterior del proyecto (cabeza fotográfica) y **no están en este repositorio**.

Documento hermano: `ARQUITECTURA.md` (backend, contratos, despliegue, control por IA). Aquí se describe la **fábrica de avatares FLAME** y cómo encaja en esa arquitectura. Las fases de este documento llevan prefijo **F**; las del backend (B0–B3) están en `ARQUITECTURA.md`.

## 1. Objetivo
Sustituir la cabeza actual (superelipsoide paramétrica de 120×160, con ojos/cejas/boca como objetos aparte sobre `surfaceZ`) por una cabeza **FLAME ajustada a las tres fotos** (frontal, perfil, 3/4), con topología anatómica: la piel se deforma al sonreír, abrir la boca o fruncir el ceño. Se mantiene la app React + three.js como renderizador; quien decide qué expresar (panel manual, guion o IA) es el backend, mediante eventos.

| | Prototipo actual | Camino 1 |
|---|---|---|
| Malla | ~38.000 triángulos, superelipsoide 120×160 | FLAME, 5.023 vértices, bucles de aristas en ojos y boca |
| Expresión | objetos superpuestos sobre la piel | deformación de la propia malla (expresión + mandíbula + ojos) |
| Forma | 10 presets + perfil de anchura w(y) de 5 puntos y sliders | parámetros de identidad ajustados a las 3 fotos |
| Piel/color | color de piel único y paleta (sin foto) | textura albedo proyectada en el UV de FLAME |
| Pelo | 7 peinados procedimentales (`hair.js`), cascarón sobre la malla | se mantiene la carcasa, adaptada a la cabeza FLAME |

## 2. FLAME en pocas líneas
- Modelo estadístico de cabeza: forma de identidad lineal + expresión lineal + *skinning* con articulaciones de cuello, mandíbula y ojos + correctivos dependientes de la pose. Salida: **5.023 vértices** (Li et al., 2017).
- Parámetros: forma β, expresión ψ, pose θ (rotación global y 4 articulaciones: cuello, mandíbula, dos ojos). FLAME 2020: 300 componentes de forma y 100 de expresión. FLAME 2023: 150 de forma y 65 de expresión (la deformación por mandíbula va incluida en la expresión).
- **No incluye** pelo, dientes ni textura (los ajustadores usan un modelo de albedo aparte, p. ej. derivado de Basel Face Model en DECA).
- Las componentes de expresión son PCA, **no semánticas** (no equivalen a "cejas arriba"). Ver §6.

## 3. Licencia
- FLAME 2020/2023: solo investigación no comercial; requiere registro en flame.is.tue.mpg.de.
- **FLAME 2023 Open**: CC-BY-4.0 (publicada en nov. 2025), con código de conversión de los parámetros de expresión de FLAME 2023 a la versión Open.
- Decisión: desarrollar con FLAME 2023 (compatible con los ajustadores) y, si el uso pasa a ser comercial, migrar a 2023 Open con el código de conversión.
- Comprobar también la licencia de cada ajustador y de sus pesos antes de redistribuir nada.
- **Despliegue en VPS:** servir `avatar.glb` públicamente es distribuir una malla derivada de FLAME. Si el VPS es público o el uso es comercial, revisar los términos de la licencia antes de publicar; con FLAME 2023 Open (CC-BY-4.0) basta con la atribución.

## 4. Pipeline

```
fotos ──► preproceso ──► ajuste FLAME (identidad, 3 vistas) ──► validación ──► textura UV ──► glTF ──► app React
                              │                                       │
                         Pixel3DMM / MICA                  reproyección de los 478
                         (SMIRK para expresión)            landmarks de MediaPipe
```

1. **Preproceso.** Recorte por vista, landmarks MediaPipe (478 puntos) y máscara de piel. *(Los recortes y `tools/landmarks.json` de la versión fotográfica anterior no están en este repo; hay que regenerarlos.)*
2. **Ajuste de identidad.** Pixel3DMM: ajuste FLAME a una imagen o a varias (modo multi-imagen). MICA aporta identidad con escala métrica. SMIRK, para reconstruir expresión si se parte de fotos con gesto. DECA/EMOCA quedan como alternativa y comparación.
3. **Validación.** Reproyectar los 478 landmarks sobre cada foto: error RMS por vista, normalizado por la distancia ojos→mentón. Criterio de aceptación: **< 2 %** en frontal y 3/4, **< 3 %** en perfil, y contorno de perfil dentro de 3 px del perfil medido (`profile_points.json`, de la versión fotográfica anterior; hay que regenerarlo).
4. **Textura.** Proyectar las tres fotos al UV de FLAME y mezclar por ángulo de visión. Opción poligonal: color plano por triángulo, como ahora.
5. **Exportación del avatar bundle.** `avatar.glb` (malla con esqueleto de cuello, mandíbula y 2 ojos, y *morph targets* para los primeros 50 componentes de expresión más los *visemes* si se quiere habla) y `manifest.json` según el contrato de `ARQUITECTURA.md` §5.
6. **App.** `FlameFace.jsx` carga el bundle que sirve el backend y mueve pose y morph targets desde el mismo estado de 15 parámetros, alimentado por los eventos del backend o por el panel manual.

## 5. Piezas que FLAME no trae
- **Dientes y cavidad bucal:** reutilizar el interior de boca actual y anclarlo a la articulación de la mandíbula.
- **Ojos:** FLAME mueve los ojos con articulaciones; el iris, la pupila y el brillo se mantienen como en el rig actual, colocados en las posiciones de los globos de FLAME.
- **Pelo:** cascarón actual (`hair.js` usa la rejilla `head.grid` de la cabeza paramétrica), regenerado sobre la cabeza FLAME. Mejora posterior: mechones con volumen.
- **Rubor y pupila:** no son geometría; siguen siendo textura/shader.

## 6. Mapeo de los 15 parámetros actuales a FLAME

| Parámetro actual | En FLAME |
|---|---|
| headPitch, headYaw, headRoll | rotación global / articulación del cuello (directo) |
| gazeX, gazeY | articulaciones de los ojos (directo) |
| mouthOpen | rotación de la mandíbula, eje x (directo) |
| eyeOpen, squint, browHeight, browTilt, smile, asym, mouthWidth | componentes de expresión ψ (requieren una base semántica, ver abajo) |
| pupil, blush | shader/textura, sin cambio |

**Base semántica por optimización de landmarks.** Los landmarks son lineales en ψ (embedding baricéntrico sobre la malla), así que para cada parámetro semántico *k* se define un desplazamiento objetivo Δₖ de landmarks (p. ej. `browHeight`: +Δy en los landmarks de las cejas) y se resuelve en forma cerrada:

ψₖ = argmin ‖L(ψ) − L₀ − Δₖ‖² + λ‖ψ‖²

La pose de expresión es entonces ψ = Σ pₖ·ψₖ, con pₖ el valor de cada parámetro (slider o evento de la IA). Los ψₖ y el rango de cada parámetro se escriben en `manifest.json` (`semantic` y `params`); el backend usa esos rangos para validar lo que emite la IA. Los desplazamientos Δₖ se calibran con la geometría del rig actual (`Eye`, `Brow`, `Mouth`, `Cheek` en `Face.jsx`) y se validan con SMIRK sobre fotos de cada emoción. Así los sliders siguen significando lo mismo que ahora y no hace falta entrenar nada.

Nota: no existe un mapeo oficial FLAME→ARKit de 52 blendshapes. EmoTalk, por ejemplo, creó 52 plantillas FLAME con animadores. Este proyecto no lo necesita; solo sería necesario para captura en vivo con salida ARKit.

## 7. Entorno de ejecución
- La fábrica corre en una máquina con Python 3.10+, PyTorch y **GPU CUDA** (recomendada; Pixel3DMM y MICA son pesados). Es el único componente que necesita GPU: el backend (FastAPI) y el frontend no. Node 18+ para la app. Backend y fábrica comparten entorno Python.
- Los modelos y pesos (FLAME, MICA, Pixel3DMM, SMIRK) se descargan en tu máquina tras aceptar sus licencias; el entorno de desarrollo remoto no tiene acceso a esos sitios.
- Las rutas y versiones exactas dependen del README de cada repositorio; se fijan en `requirements.txt` y `scripts/setup.md` durante la Fase 0.

## 8. Estructura del repositorio
La estructura completa (frontend, `server/`, `contracts/`) está en `ARQUITECTURA.md` §11. La parte de este documento es `pipeline/`:
```
pipeline/
├─ 01_preprocess.py        # recortes, landmarks, máscaras
├─ 02_fit_flame.py         # ajuste multi-vista (Pixel3DMM/MICA)
├─ 03_validate.py          # reproyección + error por vista
├─ 04_texture.py           # proyección de fotos al UV
├─ 05_semantic_basis.py    # ψₖ por optimización de landmarks (§6) → manifest.json
└─ 06_export_gltf.py       # avatar.glb + manifest.json (bundle)
```
Se ejecuta con `python -m pipeline.run --photos data/<persona> --out bundle/<persona>`. En la fase B3 el backend la lanza como *worker*.

## 9. Fases y criterios de aceptación
Las fases F se pueden ejecutar en paralelo a B0–B2 del backend: el control por IA se prueba primero con el avatar actual. **F2 requiere el contrato de manifiesto de B0.**

| Fase | Entrega | Criterio |
|---|---|---|
| F0 | Entorno de la fábrica + FLAME y ajustadores funcionando con una foto de prueba | el ajustador devuelve una malla FLAME renderizable; se anota la VRAM usada en `docs/setup.md` |
| F1 | Ajuste con las 3 fotos + validación | error de reproyección dentro de §4.3 |
| F2 | Bundle (`glb` + `manifest.json`) cargado en la app desde el backend | cabeza visible, rotación y mirada correctas, pose por eventos y por sliders |
| F3 | Base semántica (§6) en el manifiesto | cada emoción actual reconocible y simétrica con asym = 0; el backend recorta a los rangos del manifiesto |
| F4 | Textura UV y boca/ojos/pelo integrados | sin costuras visibles en frontal, 3/4 y perfil; el avatar FLAME sustituye al prototipo sin cambiar el backend |
| F5 (opcional) | Captura en vivo con MediaPipe en el navegador | latencia < 50 ms por frame en el equipo local |

## 10. Riesgos
- **Fotos generadas por IA:** su geometría no es coherente entre vistas (ya medido: ángulo de 25° con los iris y 34° con la línea media). El ajuste multi-vista puede encontrar restricciones contradictorias. Mitigación: ponderar frontal y perfil por encima del 3/4 y comparar con el ajuste de una sola imagen.
- **Pixel3DMM en multi-imagen** está pensado para varias imágenes de la misma persona con distintas poses y expresiones; con una tríada generada hay que comprobar que converge a una sola identidad.
- **Expresión PCA:** sin la base semántica (§6) los sliders no serían interpretables.
- **Sin arrugas ni detalle fino:** FLAME es una malla de 5.023 vértices; el detalle de piel requeriría mapas de normales/desplazamiento (p. ej. DECA).
- **Licencias:** ver §3.

## 11. Referencias
- FLAME: https://flame.is.tue.mpg.de/ · artículo: https://download.is.tue.mpg.de/flame/flame_paper.pdf
- DECA: https://arxiv.org/abs/2012.04012 · RingNet (precursor): https://arxiv.org/abs/1905.06817
- MICA (escala métrica): https://arxiv.org/abs/2204.06607
- SMIRK (expresión): https://arxiv.org/abs/2404.04104 · https://georgeretsi.github.io/smirk/
- Pixel3DMM: https://arxiv.org/abs/2505.00615 · https://github.com/SimonGiebenhain/pixel3dmm
- EmoTalk (52 blendshapes ARKit ↔ FLAME): https://arxiv.org/abs/2303.11089
