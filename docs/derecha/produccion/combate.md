# Spec — Combate: lo que falta para que los avatares peleen

> **Estado: análisis y propuesta (2026-12-06), sin código.** Recoge el inventario de mecánicas pendientes hablado en la conversación. Parte de lo que ya existe: posturas y secuencias de karate ([golpes_de_puno.md](../../izquierda/avatar/posturas/golpes_de_puno.md), [patadas.md](../../izquierda/avatar/posturas/patadas.md), [kata_ananku.md](../../izquierda/avatar/posturas/kata_ananku.md)), caminar, correr y saltar ([acciones.md](acciones.md)), reacciones por avatar y hasta 6 avatares. Es parte de la línea R del [roadmap](../../ROADMAP.md).

> **Contexto de plataforma (2026-12-06):** si la aplicación llega a ser la plataforma de [plataforma.md](../../transversal/plataforma.md), el combate entre mundos (atacar, destruir, defender) se diseña en [conflicto_entre_mundos.md](../../transversal/conflicto_entre_mundos.md): allí el impacto **lo decide el servidor** y la primera versión es un **asedio asíncrono con repetición**, no una pelea en tiempo real. Esta spec sigue siendo válida para las mecánicas del **avatar** (golpear, reaccionar, defender) y para pelear **coreografiado** al rodar vídeos.

**Criterio de aceptación (primera versión):** dos avatares se acercan, uno da un puñetazo o una patada que **toca** al otro, el rival **reacciona** (se tambalea o retrocede) y se puede rodar la escena a mano.

## 1. Lo que hay y lo que falta

Hay: golpes de puño cerrado (zuki, uraken, tetsui; **sin** golpes de mano abierta porque el avatar no tiene manos), patadas (mae-geri, mawashi-geri, yoko-geri, kakato-geri…), la kata Ananku como secuencias, postura de combate, `poseSpeed` (transición rápida para golpear), reacciones por avatar. Todo son **secuencias de posturas hechas a mano**; ninguna mecánica es una acción con sentido.

## 2. Las mecánicas que faltan (9)

### Imprescindibles
1. **Orientarse hacia el rival:** girar y mirar a otro avatar y seguirlo mientras se mueve (`avatar.look`). Hoy solo se gira con el teclado o con un número.
2. **Ir a un punto o a un avatar:** el destino (x, y) de la fase 3 de CAMINAR, para acercarse a una distancia de golpe.
3. **Golpear como acción:** puñetazo y patada con principio y fin (preparar, golpear, retornar, apoyar el pie), con avance al golpear (un paso con la patada). Hoy son secuencias sueltas.
4. **Detectar el impacto:** saber que la mano o el pie del atacante llega al cuerpo del rival. El anclaje es cinemático y sin física, así que habría que añadir **esferas de contacto en las extremidades y en el cuerpo** (ya se usan esferas para el suelo, ver cuerpo.md §4).

### Para que parezca combate
5. **Reacción al golpe:** tambalearse, retroceder, caer, según dónde y con qué fuerza le dieron. `reactions.js` existe; hay que engancharlo al impacto y dar un empujón de retroceso con los pies plantados (IK).
6. **Defensa:** bloqueo con los brazos, esquiva (agacharse o apartarse), y caer y levantarse del suelo.
7. **Guardia en movimiento:** caminar en postura de combate (pasos cortos, de lado, hacia atrás). Hoy caminar es solo hacia delante y erguido.

### Más adelante
8. **Ritmo y combos:** encadenar golpes con tiempos para que un guion pueda decir «ataque A, bloqueo B, contraataque».
9. **Control o IA:** quién decide el golpe. Para escenas manuales basta el teclado (puño, patada, bloqueo); la IA llegaría con el backend.

## 3. Decisión que lo condiciona todo

**¿La pelea es coreografiada o con impacto detectado?**

| | Coreografiada | Con impacto detectado |
|---|---|---|
| Qué es | Cada avatar sigue su guion; los impactos se sincronizan a mano | El golpe toca al rival y éste reacciona solo |
| Coste | Mucho menor; suele verse mejor en cámara | Contactos, fuerzas y reacciones por zonas |
| Sirve para | Vídeos y *machinima* ([produccion_de_video.md](produccion_de_video.md)) | Juego o control por IA |
| Multijugador | Solo se sincroniza el guion | Autoridad en el servidor y latencia ([multijugador.md](../../transversal/multijugador.md)) |

Recomendación: empezar **coreografiada** (mecánicas 1, 2, 3 y 5 con el impacto marcado en el guion) y dejar la detección (4) para cuando haga falta.

## 4. Orden propuesto

1. Orientarse al rival e ir a un punto (1 y 2).
2. Golpe como acción con impacto marcado o detectado (3 y 4).
3. Reacción al golpe (5).
4. Guardia en movimiento y defensa (6 y 7).

Con 1–5 se puede rodar una pelea entre dos avatares a mano. Lo demás es refinamiento.

## 5. Límites ya conocidos

- Sin manos ni dedos: solo puño cerrado.
- Sin colisión entre avatares (coordenadas.md §8): hoy se atraviesan.
- El anclaje es cinemático y sin física: el empujón y la caída serían animaciones, no simulación.
- Atravesar objetos al caminar: no hay colisión lateral con los objetos del escenario.
