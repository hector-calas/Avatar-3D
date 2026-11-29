# Patadas

Siete secuencias de práctica, una por patada, en `Postura y posicion/Patadas/` (`Patada_01_Mae_geri.json` … `Patada_07_Fumikomi_geri.json`). Usan los movimientos del cuerpo que se añadieron para ellas: **giro de cadera** (`hy`, la pelvis y las piernas sobre el pie de apoyo; hombros y cabeza no giran), **giro de torso** (`tt`), **inclinación lateral** del tronco sobre la pierna de apoyo (`tl`), **inclinación adelante/atrás** (`tb`) y el **giro de la pierna sobre su eje** (`hrR`/`hrL`).

Esta lista y los ángulos son míos, no de una fuente de Jyoshinmon; se ajustaron a ojo mirando el avatar de perfil y de frente.

## Estructura común

Cada secuencia son 5 pasos, con bucle, mirando a 3:00 (giro −90°), sin desplazamiento. Patea la pierna derecha (R, la que queda del lado de la cámara); la izquierda es la de apoyo (cadera 5°, rodilla −15°). El pie de apoyo se queda fijo (posición y rumbo) mientras la pelvis gira: lo resuelve el propio cuerpo (ver «Giro de cadera» en el README), ya no hace falta contrarrestarlo en la secuencia. `tt` se mide respecto al cuerpo, no a la pelvis: los hombros solo giran lo que diga `tt`.

| Paso | ms | Qué ocurre |
|---|---|---|
| Guardia | 700 | De pie (Heiko) con la guardia alta |
| Levanta la rodilla | 450 (600 en el hacha) | Recoge la pierna que va a patear |
| **Patada** | 300 (280 en el hacha) | Extiende la pierna y gira la cadera y el torso |
| Recoge | 400 (450 en el hacha) | Vuelve a la posición de recogida |
| Apoya | 600 | Apoya el pie y vuelve a la guardia |

## Las patadas (paso de la patada)

Pierna que patea: adelantar / rodilla / apertura / giro de la pierna. Tronco: giro de cadera / giro de torso / inclinación lateral / inclinación adelante. Todo en grados; en el tronco, **+ = hacia el lado R** (el de la pierna que patea) y la inclinación lateral negativa es hacia la pierna de apoyo.

| N.º | Patada | Pierna | Cadera / torso / lateral / adelante | Qué se busca |
|---|---|---|---|---|
| 1 | **Mae-geri** (patada frontal) | 85 / -5 / 0 / 0 | -10 / -5 / -10 / -12 | La pierna se extiende al frente; la cadera empuja y el tronco se echa atrás |
| 2 | **Mawashi-geri** (patada circular) | 50 / -15 / 60 / -10 | -55 / -20 / -25 / 0 | La pelvis gira sobre la pierna de apoyo y el gemelo barre en arco; el tronco se inclina sobre la pierna de apoyo |
| 3 | **Yoko-geri** (patada lateral) | 0 / -5 / 85 / 0 | 45 / 15 / -40 / 0 | La pierna sale hacia el lado; la cadera gira y el tronco se inclina sobre la pierna de apoyo |
| 4 | **Kakato-otoshi-geri** (patada de hacha) | 25 / -5 / 0 / 0 | 0 / 0 / 0 / 20 | La pierna cae de arriba abajo y el tronco se inclina hacia delante |
| 5 | **Mikazuki-geri** (patada media luna) | 80 / -5 / 10 / -35 | -30 / -10 / -20 / -5 | La pierna extendida barre hacia dentro con la cadera girada |
| 6 | **Ura-mawashi-geri** (patada circular invertida) | 60 / -20 / 40 / 75 | -40 / -15 / -20 / 0 | El talón barre hacia dentro desde fuera, con la cadera girada |
| 7 | **Fumikomi-geri** (patada de pisotón lateral baja) | 25 / -10 / 50 / 0 | 30 / 10 / -30 / 0 | Empuja hacia el lado y abajo, a la altura de la rodilla, inclinado sobre la pierna de apoyo |

En los pasos de recogida los valores son más suaves (la cadera gira la mitad, el tronco casi recto), para que la patada se vea como un movimiento y no como un cambio de postura.

## Patadas que no se incluyen

- **Ushiro-geri** (hacia atrás): la cadera solo llega a −50° hacia atrás; ahora el tronco se podría inclinar, pero la pierna sigue sin llegar.
- **Ushiro-mawashi-geri**: necesita girar el cuerpo de espaldas durante la patada y recorrer la vuelta entera.
- **Tobi-geri** (con salto): el avatar no salta; el anclaje siempre apoya el pie más bajo en el suelo.
- **Hiza-geri** (rodillada): no es una patada.

## Límites

- Sin tobillo ni pie articulado, no se distingue la superficie con que se golpea (bola, empeine, canto o talón).
- La pelvis gira sobre su centro, no sobre el pie de apoyo, así que el pie de apoyo se desplaza unas décimas de unidad al girar. No hay traslado del peso del cuerpo.
- El mawashi, el mikazuki y el ura-mawashi siguen pareciéndose entre sí: solo difieren en pequeños cambios de giro y apertura. El mikazuki es el que menos se reconoce.
- No se ha comprobado cómo se ven las secuencias en movimiento (solo los pasos fijos), ni el equilibrio dinámico.
