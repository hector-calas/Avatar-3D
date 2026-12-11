# Coordenadas y posición de los avatares

Define los dos sistemas de coordenadas del proyecto (el del avatar y el del escenario), cómo se pasa de uno a otro y dónde se coloca cada avatar. Cada apartado indica si **ya existe** en el código o si está **propuesto**.

## 1. Convención

- Ejes **diestros** (regla de la mano derecha), con **Z hacia arriba**.
- X → derecha, Y → hacia dentro (lejos de la cámara de frente), Z → arriba.
- Es la convención que muestra el gizmo de la esquina superior derecha ([AxesGizmo.jsx](../../src/AxesGizmo.jsx)).
- **Internamente el código usa la de three.js** (Y arriba, Z hacia la cámara). La correspondencia es:

| Documento | three.js |
|-----------|----------|
| X         | +x       |
| Y         | −z       |
| Z         | +y       |

- Unidades: las de la escena de three.js. La cabeza esférica por defecto mide 0.96 de radio vertical y el avatar completo unos 6.4 de alto. No están ligadas a metros.
- Ángulos: giro (`yaw`) en grados, 0° = de frente a la cámara, positivo hacia 9:00 y negativo hacia 3:00 (ver `src/ananku.js`).

## 2. Sistema del avatar (egocéntrico)

**Origen: el centro de la cabeza.** Cada avatar mide todo su cuerpo desde ahí. *(Ya existe.)*

- Toda la geometría de [Face.jsx](../../src/Face.jsx) y [Body2.jsx](../../src/Body2.jsx) se construye alrededor de ese punto. El cuello, el torso y las piernas cuelgan de `head.bottom` (−0.96 con la cabeza esférica).
- Los ejes del avatar son los de la convención anterior, orientados con el avatar: X a su derecha, Y hacia donde mira, Z hacia arriba.
- Valores de referencia con la configuración por defecto (en unidades de three.js, eje vertical = y):

| Punto                    | Altura aprox. |
|--------------------------|---------------|
| Centro de la cabeza      | 0             |
| Base de la cabeza        | −0.96         |
| Cadera (articulación)    | −2.55         |
| Suela del pie            | −5.43         |

- **El suelo es un dato derivado**, no una constante del avatar. Desde el avatar, «el suelo está a *h* por debajo de mí». Con las piernas por defecto, *h* ≈ 5.43; cambia al agacharse, sentarse o alargar las piernas.
- **Giro del avatar:** gira alrededor de la vertical que pasa por el origen (la cabeza). Es `poseBodyYaw`, aplicado en el grupo `root` de `Face.jsx`.

## 3. Sistema del escenario (global)

Es donde conviven todos los avatares y objetos. *(Implementado para un avatar: suelo en `GROUND_Y = 0` en [ground.js](../../src/ground.js); posición editable en la pestaña «Posición» del panel derecho.)*

- **Origen:** un punto del suelo elegido como centro del escenario.
- **Suelo en Z = 0.** Todo lo que está sobre el suelo tiene Z positiva.
- X e Y son el plano del suelo. Z es la altura sobre él.
- El disco del suelo, la luz de sombra y las cámaras se definen en este sistema.

### Notas de la implementación
- **Suavizado:** el avatar se acerca a `x`, `y` y `yaw` con `1 − e^(−5·dt)` (el giro por el camino corto); así una secuencia se desplaza en lugar de saltar. Está en `Face.jsx` (`placeCur`).
- **Cuando el avatar se mueve solo** (caminar, correr, girar con el teclado) la posición **la calcula `Face.jsx`** (`Body2` informa de cuánto avanza el pie de apoyo, `onAdvance`) y es el estado quien la sigue: `Face` avisa con `onWalkMove` unas 4 veces por segundo y al parar. Fuera de `±60` se recorta. Ver [acciones.md](../derecha/produccion/acciones.md).
- Con el escenario «Suelo» la cabeza del avatar por defecto queda en Z ≈ 5.44 (medido), que coincide con la suma de la cadera, el muslo, la tibia y el pie (`REST_HEAD_HEIGHT = 5.43`).
- Escenario y fondo son cosas distintas (pestaña «Entorno»). El **escenario** (`STAGES`) es el espacio 3D y hoy solo existe «Suelo», siempre activo, que es el que aplica el anclaje; el piso (su material, forma y tamaño), la luz y los objetos que se apoyan en él son parte de la escena compuesta ([entorno.md](../derecha/mundo/entorno.md)). El **fondo** (Oscuro, Estudio, Gris suave, Color libre, Transparente, Paramétrico) solo cambia lo que se ve detrás y no afecta a las coordenadas.
- Las cámaras se desplazan `REST_HEAD_HEIGHT` en vertical cuando el escenario es «Suelo» para encuadrar al avatar.

## 4. Del avatar al escenario

Cada avatar tiene una transformación que lleva sus coordenadas locales (cabeza = origen) al escenario.

| Parámetro | Quién lo decide | Significado |
|-----------|-----------------|-------------|
| `x`, `y`  | el usuario (pestaña «Avatares», sección «Posición en el escenario»), un paso de postura o de secuencia | posición de la vertical de su cabeza sobre el suelo |
| `z`       | **el contacto con el suelo** | altura de su cabeza sobre el suelo; no se elige |
| `yaw`     | el usuario o la animación | hacia dónde mira, en grados |
| `pivot`   | opcional | punto del avatar alrededor del que gira (por defecto, la cabeza; en una vuelta de salsa, el pie de apoyo) |

- **`z` es una salida.** El anclaje al suelo ([Body2.jsx](../../src/Body2.jsx), bloque «anclaje al suelo») sube o baja al avatar cada fotograma hasta que su punto más bajo toque Z = 0. *(Ya existe, con el suelo en y = −5.43 en lugar de Z = 0.)*
- Altura de referencia con el avatar por defecto: `REST_HEAD_HEIGHT = 5.43` (ground.js); medido en el navegador: 5,44.
- Puntos que cuentan para el contacto: suela del pie (4 puntos), pelvis, muslos, rodillas, pantorrillas y hombros. Los codos y las manos no sostienen el cuerpo: si cruzan el suelo, el hombro los separa. La cabeza y el torso aún no se tienen en cuenta.
- Fórmula, con `R(yaw)` la rotación alrededor de la vertical: `p_escenario = (x, y, z) + R(yaw) · (p_avatar − pivot) + R(yaw) · pivot'`, donde `pivot'` es la posición del pivote ya colocada en el escenario. En el caso por defecto (pivote = cabeza), se reduce a `p_escenario = (x, y, z) + R(yaw) · p_avatar`.

## 5. Posición de varios avatares

*(Hecho: reparto de hasta 6 avatares, ver [avatares.md](../izquierda/elenco/avatares.md).)* Cada avatar se coloca por su `x, y` y su `yaw`:

```
escenario
├── avatar A   x = −3, y = 0, yaw = 20°
├── avatar B   x =  0, y = 0, yaw =  0°
└── avatar C   x =  3, y = 0, yaw = −20°
```

- Cada uno lleva su propio suelo derivado y su propia superficie de cabeza.
- La separación mínima entre avatares debe ser mayor que su envergadura, para que no se atraviesen (no hay colisiones entre avatares).

## 6. Requisitos para varios avatares

Estado de cada cambio de código necesario:

1. **Superficie por avatar — hecho.** `surfaceZ` ya no es una variable de módulo en `Face.jsx`: viaja por el contexto `Style`, una por avatar.
2. **Grupo de transformación por avatar — hecho (sin `pivot`).** `x`, `y` y `yaw` (`avatarX`, `avatarY`, `avatarYaw`) colocan un grupo por encima del de anclaje (`lift`). El giro es siempre sobre la vertical de la cabeza; el `pivot` queda pendiente.
3. **Suelo en Z = 0 — hecho.** Disco, luz de sombra y cámaras reajustados.
4. **Estado por avatar — hecho (2026-12-05).** `App.jsx` mantiene una lista de avatares (`avatars`) con uno seleccionado, que vive en los editores (`useAvatar`, `useEmotions`); ver [avatares.md](../izquierda/elenco/avatares.md). Cada avatar tiene su secuencia y su propio reproductor (`useCastPlayer`, A5).

## 7. Decisiones

- El origen de cada avatar es el **centro de la cabeza** (decisión del autor): cada avatar mide el mundo desde sí mismo.
- La altura sobre el suelo se **calcula por contacto**, no se fija. Desde 2026-12-08 el suelo **termina en el borde del piso** para los avatares con gravedad: sin soporte caen y, por debajo de −100, mueren ([fisica_y_efectos.md](../derecha/mundo/fisica_y_efectos.md) §3).
- La convención es **diestra con Z arriba** solo para presentación; el código sigue en Y arriba.

## 8. Pendiente

- Verificar que el centro de la malla coincide con el origen en todas las formas de cabeza (se asume en la esfera; no medido en el resto).
- `pivot` del giro (p. ej. el pie de apoyo en las vueltas de salsa).
- Definir si habrá colisión entre avatares y cómo se resuelve.
- Definir qué pasa con poses que apoyan la cabeza o el torso (tumbarse).
