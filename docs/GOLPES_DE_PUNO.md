# Golpes de puño cerrado

Siete secuencias de práctica, una por golpe, en `Postura y posicion/Golpes de puno/` (`Golpe_01_Oi_zuki.json` … `Golpe_07_Tetsui_uchi.json`). Los golpes de mano abierta (shuto-uchi, haito-uchi, nukite, teisho-uchi) **no se incluyen**: el avatar no tiene manos y no se distinguirían (decisión recogida en `CLAUDE.md`).

Esta lista y las posiciones de brazo son mías, no de una fuente de Jyoshinmon; los ángulos se ajustaron a ojo mirando el avatar de perfil.

## Estructura común

Cada secuencia son 5 pasos, con bucle, mirando a 3:00 (giro −90°, de perfil para que se vea el golpe):

| Paso | ms | Piernas | Posición X |
|---|---|---|---|
| Preparación | 800 | Heiko (cadera 10°, rodilla −18°/−20°) | +1,07 |
| Postura | 600 | zenkutsu con la derecha delante (la de Zenkutsu 1) | −1,07 |
| **Golpe** | 350 | zenkutsu | −1,07 |
| Retira | 550 | zenkutsu | −1,07 |
| Preparación (fin) | 700 | Heiko | +1,07 |

Los 2,14 de avance son los de Heiko a zenkutsu del proyecto (ver `KATA_ANANKU.md`). Todos los golpes se dan desde zenkutsu con la derecha delante; el brazo que golpea es el derecho salvo en el gyaku-zuki y el age-zuki (izquierdo). El otro brazo queda en hikite (recogido) o en guardia, según el golpe.

## Los golpes

Brazo = levantar / adelantar / codo, en grados; el antebrazo apunta a «adelantar + codo» desde abajo.

| N.º | Golpe | Brazo | Preparado | En el golpe | Qué se busca |
|---|---|---|---|---|---|
| 1 | **Oi-zuki** | der. | hikite 10°/−45°/128° | 6°/87°/0° | puñetazo recto al frente, con el brazo del lado de la pierna adelantada |
| 2 | **Gyaku-zuki** | izq. | hikite | 6°/87°/0° | igual, con el brazo contrario a la pierna adelantada |
| 3 | **Kizami-zuki** | der. | guardia 15°/35°/105° | 6°/87°/0° | golpe corto del brazo adelantado; el otro queda en guardia |
| 4 | **Age-zuki** | izq. | 8°/5°/85° (puño bajo el abdomen) | 12°/45°/125° | el puño sube hacia el mentón, antebrazo casi vertical |
| 5 | **Mawashi-zuki** | der. | hikite | 80°/25°/100° | brazo levantado hacia el lado, codo doblado, cierra en arco |
| 6 | **Uraken-uchi** | der. | 20°/40°/130° (puño junto al hombro opuesto) | 10°/80°/40° | el antebrazo se lanza hacia delante con el codo medio doblado |
| 7 | **Tetsui-uchi** | der. | 10°/110°/80° (puño sobre la cabeza) | 10°/30°/35° | el puño cae de arriba abajo, hacia delante y abajo |

## Límites

- Sin manos, el oi-zuki, el gyaku-zuki y el kizami-zuki se ven iguales entre sí en el paso del golpe; se diferencian por el brazo que golpea, la guardia y la pierna adelantada. Tampoco se ve qué parte del puño golpea (nudillos, dorso o canto).
- El uraken-uchi y el tetsui-uchi se reconocen por la trayectoria (el recorrido entre los pasos «Postura» y «Golpe»), no por la posición final; con 350 ms entre pasos y suavizado exponencial el movimiento es una aproximación.
- El mawashi-zuki es el menos claro: el arco lateral se aprecia mejor de frente, y no he comprobado esa vista (el giro que probé no se aplicó en la captura).
- No hay giro de cadera ni de hombros en el gyaku-zuki (el cuerpo gira entero o no gira), ni kiai.
