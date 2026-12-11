# Spec — Posturas (pestaña **Posturas**, grupo Avatar, barra izquierda)

> **Estado: hecho (2026-12-06).** Pestaña `posturas` · panel `panels/PosturesPanel.jsx` (+ `PostureFile.jsx`) · estado `poseXxx` en `state/avatarState.js` · articulaciones en `Body2.jsx` · datos de partida en `stances.js` · formato en `state/postureFile.js`. Los datos de karate están en [posturas/](posturas/). Esta spec reúne lo que antes estaba repartido entre el README y [cuerpo.md](cuerpo.md) §3.

**Criterio de aceptación:** el usuario coloca al avatar en cualquier postura con deslizadores (tronco, cadera, cabeza, brazos, piernas y orientación) o con una postura hecha, controla la rapidez con que llega a ella, y guarda y carga la postura (con o sin su posición en el escenario) como archivo.

## 1. Interfaz: secciones de la pestaña

| Sección | Qué hay | Claves |
|---|---|---|
| **Guardar / cargar postura** | `↓ Guardar` / `↑ Cargar`, casilla «Incluir posición en el escenario» y «☁ Biblioteca»; también en ☰ Archivo | formato de postura |
| **Orientación** | Giro (yaw, ±180°) y atajos de reloj (12:00, 2:00, 11:00, 9:00, 3:00, 6:00) | `poseBodyYaw` |
| **Transición** | Velocidad al llegar a la postura (0,5–6×) | `poseSpeed` (`sp`) |
| **Tronco** | Inclinar adelante / atrás, de lado y girar | `poseTorsoBend`, `poseTorsoLean`, `poseTorsoTwist` |
| **Cadera** | Girar la cadera | `poseHipYaw` |
| **Cabeza** | Girar, asentir e inclinar de lado | `poseHeadTurn`, `poseHeadNod`, `poseHeadTilt` |
| **Brazos** | Levantar (lateral), adelantar / atrasar, doblar codo y girar el brazo | `poseArmRaise`, `poseArmFwd`, `poseElbow`, `poseArmTwist` (R y L) |
| **Piernas** | Adelantar / atrasar, apertura lateral, doblar rodilla y giro de cadera de la pierna | `poseLegFwd`, `poseLegAbd`, `poseKnee`, `poseLegTwist` (R y L) |
| **Posturas hechas** | Genéricas (Reposo, Cruz (T), A-pose, Atención) y 10 del karate Jyoshinmon Shorin-Ryu (Zenkutsu, Kokutsu, Kiba, Naihanchi, Shiko, Nekoashi, Kosa, Tsuru, Hachiji, Heisoku) | `stances.js` |

## 2. Parámetros y rangos

Ángulos en grados; `+` es hacia el lado R (+x) salvo que se diga otra cosa. Se guardan en posturas y secuencias en formato corto (`POSE_KEYS` en `state/avatarState.js`).

| Articulación | Claves (corto) | Rango | Nota |
|---|---|---|---|
| Brazo: levantar (lateral) | `poseArmRaiseR/L` (`arR`, `arL`) | 0–160 | |
| Brazo: adelantar / atrasar | `poseArmFwdR/L` (`afR`, `afL`) | −50–130 | |
| Codo | `poseElbowR/L` (`eR`, `eL`) | 0–170 | v2 en grados; v1 era 0–1 |
| Giro del brazo sobre su eje | `poseArmTwistR/L` (`twR`, `twL`) | ±90 | + = hacia fuera |
| Pierna: adelantar / atrasar | `poseLegFwdR/L` (`lfR`, `lfL`) | −50–160 | |
| Pierna: apertura lateral | `poseLegAbdR/L` (`abdR`, `abdL`) | 0–90 | |
| Rodilla | `poseKneeR/L` (`kR`, `kL`) | −150–0 | negativo = flexionada |
| Giro de la pierna sobre su eje | `poseLegTwistR/L` (`hrR`, `hrL`) | ±90 | + = hacia fuera |
| Tronco: inclinación | `poseTorsoBend` (`tb`) | −30–60 | + = adelante |
| Tronco: lateral | `poseTorsoLean` (`tl`) | ±45 | |
| Tronco: giro | `poseTorsoTwist` (`tt`) | ±90 | cuello, torso, pecho, brazos y cabeza giran juntos sobre la cintura |
| Cadera: giro de la pelvis | `poseHipYaw` (`hy`) | ±90 | ver §3 |
| Cabeza | `poseHeadTurn`, `poseHeadNod`, `poseHeadTilt` (`hh`, `hp`, `hl`) | ±90, ±45, ±45 | giran sobre el cuello y se suman a las emociones |
| Giro del cuerpo | `poseBodyYaw` (`yaw`) | ±180 | rota cabeza y cuerpo juntos (suavizado `1 − e^(−6·dt)`) |
| Velocidad de transición | `poseSpeed` (`sp`) | 0,5–6 | 1 = suave; 3–5 casi de golpe |

## 3. Cómo funciona

- **Suavizado:** las articulaciones se acercan a la postura con un muelle (`1 − e^(−k·dt)`, `k` = 8 × `poseSpeed`); una capa de marcha, de salto o de saludo se mezcla encima ([acciones.md](../../derecha/produccion/acciones.md)). La cabeza lee los giros suavizados que `Body2` publica en `bendRef`.
- **Velocidad de transición:** `sp` multiplica la rapidez con que se llega a la postura (con `sp` = 5, unos 150 ms). Se guarda **en cada postura**, así que en una secuencia cada paso lleva la suya: lenta para preparar, rápida para golpear y recoger. No afecta al giro del cuerpo ni a la posición. Ejemplo: `Postura y posicion/Secuencias_combate/patada frontal 2.json`.
- **Giro de cadera** (`hy`, `Body2.jsx → applyHipYaw`): la pelvis y las piernas giran sobre la vertical del pie de apoyo, o del punto medio entre los pies si apoyan los dos (el apoyo de cada pie sale de la altura de su suela). Los pies apoyados conservan posición, rumbo e inclinación por IK numérica (cadera, giro de la pierna, rodilla y pie); el pie libre acompaña a la pelvis. Hombros y cabeza no giran, solo siguen el desplazamiento de la cintura; `tt` se mide respecto al cuerpo.
- **Reverencia:** los brazos cuelgan rectos si «adelantar» = inclinación del tronco.
- **Posturas de partida:** diez del karate en `stances.js` (y datos de `ananku.js`, `salsa.js`, sin interfaz); archivos de ejemplo en `Postura y posicion/` (`Camina_1`–`8`, `Postura_de_combate`, golpes de puño, patadas, secuencias de combate). Detalle del karate en [posturas/](posturas/): [golpes_de_puno.md](posturas/golpes_de_puno.md), [patadas.md](posturas/patadas.md), [kata_ananku.md](posturas/kata_ananku.md).

## 4. Modelo de datos

Archivo de postura: `{ v, type: 'posture', name, pose: { arR…kL, twR, twL, hrR, hrL, tb, tl, tt, hy, hh, hp, hl, sp, yaw }, pos?: { x, y, yaw } }`. `pos` solo si se marca «Incluir posición»; la altura Z no se guarda. Acepta también el formato antiguo `{ postures: {…} }` (usa la primera) y los archivos sin `hh/hp/hl` (valen 0). Ver [archivo.md](../../transversal/archivo.md).

## 5. Límites

- **Giro de cadera:** sin traslado real del peso; no se aplica al caminar (en marcha la pelvis no gira); si el pie queda fuera de alcance, la pierna se estira.
- **Sin manos ni dedos:** no se ven puños cerrados ni la barbilla recogida; por eso no hay golpes de mano abierta (shuto-uchi, haito-uchi, nukite, teisho-uchi).
- **Karate:** faltan ushiro-geri, ushiro-mawashi y los saltos; la kata Ananku es una propuesta, no la versión oficial de Jyoshinmon.
- No hay interpolación entre posturas más allá del muelle: una secuencia no define curvas de tiempo ([secuencias.md](../../derecha/produccion/secuencias.md)).

## 6. Pendiente

- **Pivote del giro** del cuerpo (p. ej. sobre un pie, para las vueltas de salsa) y poses que apoyan la cabeza o el torso (tumbarse): ver [coordenadas.md](../../transversal/coordenadas.md) §8.
- Convertir `ananku.js` y `salsa.js` en archivos de secuencia.

## Pasos de baile (2026-12-11)
Once bailes genéricos y conocidos como pasos, al estilo de los vídeos que enseñan a bailar (un paso = una postura, con su nombre y su tiempo): **Floss**, **Dab**, **Running man**, **YMCA**, **Disco**, **Sprinkler**, **Robot**, **Pollito**, **Caballo**, **Charleston** y **Zombi**; 6 pasos cada uno (66 posturas, de 2,6 a 5,2 s por vuelta). Salen de `tools/bailes/bailes.py` en `Postura y posicion/Bailes/<Baile>/` —un archivo de postura por paso (Posturas → Cargar) y una secuencia que los encadena (Secuencias → Cargar, en bucle)—. Los pasos de un lado se generan con `espejo()` (se cambian derecha e izquierda y se invierten los giros). `tools/bailes/vista_previa.py` pone un avatar por paso en el estudio y saca una captura de frente y otra de tres cuartos para revisar los ángulos.
**Verificado:** las 66 posturas y las 11 secuencias pasan `parsePosture` y `parseSequence` sin perder pasos; capturas de todos: el Dab, el running man, las letras del YMCA, el disco, el sprinkler (el brazo avanza con el giro del cuerpo), el caballo y el charleston se reconocen; el Floss se lee mejor en tres cuartos; el robot y el pollito son los más flojos (sin manos ni codos de verdad, parecen una T con los brazos doblados). **Límites:** el avatar no tiene manos ni dedos, así que los gestos de mano se aproximan con el brazo y el codo; los movimientos de cadera y hombros son los que permiten `hy`, `tt` y `tl`; no hay música; no se han reproducido en la aplicación con la transición real (solo se ha visto cada postura quieta); son pasos genéricos, **no** las coreografías completas de ningún creador de TikTok.
