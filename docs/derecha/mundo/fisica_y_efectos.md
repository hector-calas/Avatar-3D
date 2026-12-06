# Spec — Física y efectos: relieve del suelo, gravedad y proyectiles

> **Estado: propuesta (2026-12-06), sin código.** Ideas surgidas al usar el escenario: crear **lomas y valles** en el suelo, tener **gravedad** y construir un **cañón que dispare**. Es la línea **X** del [roadmap](../../ROADMAP.md). Parte de lo que hay hoy: el anclaje al suelo es **cinemático**, sin motor de física ([coordenadas.md](../../transversal/coordenadas.md)); el suelo es plano (`GROUND_Y = 0`, `ground.js`). Se apoya en [objetos.md](objetos.md), [entorno.md](entorno.md) y el [guion](../produccion/guion.md).

**Criterio de aceptación (primera versión):** un cañón del catálogo dispara una bola que describe una parábola, se ve el fogonazo y el humo, impacta contra el suelo (o una superficie de un objeto) con una nube de polvo, y la acción se puede lanzar a mano y desde el guion con un reloj reproducible.

## 1. Estado actual (lo que ya hay)

- **Anclaje cinemático:** cada fotograma se calcula la altura del soporte bajo las suelas (`supportFn`, `supports.js`: la mayor cara superior bajo el punto, o el suelo) y el avatar se coloca ahí. No cae: se recoloca al instante.
- **Salto y correr:** curvas fijas (`JUMP`/`jumpAt` y `hop` en `gait.js`): duran lo mismo desde cualquier altura.
- **Objetos:** estáticos; `lift` los eleva. Sin colisión lateral ni empujes ([objetos.md](objetos.md) §5).
- **Cámara** (2026-12-06): la órbita del ratón va de 5° sobre el horizonte a 90° (vista cenital), para no entrar bajo la escena ([lienzo.md](../../transversal/lienzo.md)).

## 2. Relieve del suelo (lomas y valles)

- **Mapa de alturas** paramétrico `h(x, z)`: suma de lomas y valles (gaussianas con posición, radio y altura) guardado en el archivo de escena, pequeño como el resto de datos.
- **Cambios necesarios:** malla del suelo con relieve (hoy es un disco plano) con su sombra y material; el suelo base de `makeSupportFn` pasa de `0` a `h(x, z)`; los objetos se asientan sobre el terreno (altura en su posición, o la más alta de su base para los grandes); caminar en pendiente (la IK de los pies ya existe, falta probarla y limitar la pendiente); coordinar con el piso, el fondo y los planos de agua de las escenas río, lago y costa (E6, unión piso–fondo).
- **Límites aceptados:** campo de alturas, sin cuevas ni voladizos; pendiente máxima caminable.

## 3. Gravedad

- **Qué hay:** nada; el salto es una curva.
- **Propuesta:** un estado de **velocidad vertical** por avatar (`v += g·dt`, se anula al tocar el soporte), el salto como impulso inicial y el anclaje igual que hoy, como suelo contra el que se cae. Permite caer desde plataformas y desniveles, y es la base del proyectil y del combate con impacto ([combate.md](../produccion/combate.md)).
- **Pendiente de decidir:** valor de `g` (se ajusta para que el salto actual, altura 1,8 en 0,62 s de vuelo, se vea igual); qué pasa al quitar el objeto bajo un avatar (hoy se recoloca; con gravedad caería).

## 4. Cañón y proyectiles

1. **El cañón como objeto** (fácil): tipo nuevo en `objectTypes/` (junto a los aparatos), con tubo, cureña y ruedas; parámetros de largo, calibre, elevación y giro del tubo; `support(p)` para apoyarse.
2. **El proyectil** (medio): hoy no hay objetos con movimiento propio. Un efecto con estado (posición y velocidad) que avanza cada fotograma con gravedad hasta tocar el suelo o una superficie (`supportFn`); fogonazo, humo (como la hoguera), explosión al impactar y luz puntual breve. Debe usar el **reloj fijo** de la grabación para que la toma sea reproducible.
3. **Quién dispara** (medio): acción de guion `objeto.disparar` con el id del cañón y un botón en el panel del objeto; más adelante, disparar en respuesta a eventos (combate).

**Fuera de la primera versión:** daño o destrucción al impactar (necesita la vida y las ruinas de [conflicto_entre_mundos.md](../../transversal/conflicto_entre_mundos.md)), colisión lateral con objetos y empujar avatares.

## 5. Orden propuesto

1. Cañón + proyectil con gravedad solo para el proyectil + acción de guion (pequeño y vistoso, sirve para rodar).
2. Relieve del suelo y anclaje sobre `h(x, z)`.
3. Gravedad de los avatares, caída y caminar en pendiente.
4. Daño e impacto (cuando exista el combate).

## 6. Decisiones abiertas

- ¿Se empieza por el cañón o por el relieve?
- Si la gravedad de los avatares sustituye la curva del salto o convive con ella.
- Si el proyectil rebota, se clava o desaparece al impactar.
- Cómo se guardan los proyectiles en un guion (evento con instante de disparo; la trayectoria se recalcula).
