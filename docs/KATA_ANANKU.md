# Kata Ananku (propuesta)

Secuencia de 28 pasos con su recorrido (embusen) y los saludos inicial y final, para el avatar. Está en `Postura y posicion/Ananku/`: un archivo de postura por paso (`Ananku_01_Rei_inicial_firmes.json` … `Ananku_28_Rei_final_se_incorpora.json`, con su posición) y la secuencia completa `Ananku.json` (sin bucle, 21200 ms).

## Origen y fiabilidad

**No es la versión oficial de Jyoshinmon Shorin-Ryu.** No se encontró en la web una lista de movimientos de Ananku que se pudiera comprobar; solo se sabe, de forma general, que es una kata corta de embusen en línea recta, con zenkutsu naname y muchos chudan-zuki, y que abre con un movimiento centrado que bloquea a ambos lados. Esta secuencia es una **propuesta construida con esos rasgos** y con las posturas ya afinadas del proyecto (Heiko, Zenkutsu 1 y 2, brazos recogidos). El orden y las técnicas deben revisarse con alguien que conozca la kata. Los datos antiguos de `src/ananku.js` (otra interpretación, con neko-ashi y mae-geri) siguen en el código sin usarse.

## Saludo (rei)

Se hace con el parámetro **Inclinar tronco** (`poseTorsoBend`, `tb` en los archivos), que gira cuello, torso, pecho, brazos y cabeza alrededor de la cintura (0–60°). El saludo inicial y el final son iguales, de tres pasos: de pie con los pies juntos (900 ms), reverencia de **30°** (1500 ms) y se incorpora (800 ms). Mientras el tronco está inclinado, los brazos usan «adelantar» = 33° (la inclinación más 3°) para colgar rectos; sin esa compensación se inclinarían hacia atrás con el tronco. El saludo mira hacia el frente de la kata, es decir, a 3:00 como el resto.

## Cómo está construida

**Embusen:** una línea recta a lo largo de X, centrada en el escenario. Va de `x = +6,17` a `x = −6,17` mirando a 3:00 (giro del cuerpo −90°), da media vuelta y regresa mirando a 9:00 (+90°); el último paso vuelve al punto y al giro de partida. Se ve bien con la vista **Escenario**.

**Avances:** se calcularon con la longitud del paso que da la postura Zenkutsu del proyecto (pie delantero a +1,25 de la cadera y trasero a −2,14): de Heiko al primer zenkutsu 2,14 unidades, y entre zenkutsu 3,40 (el pie delantero pasa a ser el trasero). Con esos valores el recorrido de ida (2,14 + 3 × 3,40) y el de vuelta se cierran en el punto de partida. Las alturas de suela de las dos piernas de Zenkutsu salen casi iguales (1,85 y 1,80), así que ambos pies quedan apoyados.

**Piernas** (cadera / rodilla / apertura):

| Postura | Derecha | Izquierda |
|---|---|---|
| Firmes (rei) | 0° / −2° / 0° | 0° / −2° / 0° |
| Yoi | 0° / −3° / 5° | 0° / −3° / 5° |
| Heiko | 10° / −18° / 0° | 10° / −20° / 0° |
| Zenkutsu der. delante | 68° / −74° / 27° | −50° / 0° / 14° |
| Zenkutsu izq. delante | −50° / 0° / 14° | 68° / −74° / 27° |

**Brazos** (levantar / adelantar / codo; el antebrazo apunta a «adelantar + codo» medido desde abajo):

| Técnica | Levantar | Adelantar | Codo | Antebrazo |
|---|---|---|---|---|
| Abajo | 5° | 5° | 10° | colgando |
| Rei (de pie) | 3° | 3° | 6° | colgando |
| Rei (inclinado 30°) | 3° | 33° | 6° | colgando, recto |
| Hikite (recogido) | 10° | −45° | 128° | horizontal, a la cintura |
| Zuki (puñetazo) | 6° | 87° | 0° | recto al frente |
| Gedan-barai | 10° | 15° | 30° | 45° bajo la horizontal |
| Age-uke | 15° | 50° | 125° | vertical |
| Shuto-uke | 25° | 55° | 95° | ~150° |
| Yoko (doble hacia los lados) | 55° | 25° | 45° | abierto |

## Los 28 pasos

| N.º | Paso | ms | X | Mira a | Qué ocurre |
|---|---|---|---|---|---|
| 01 | Rei inicial firmes | 900 | +6.17 | 3:00 (−90°) | De pie, pies juntos y brazos a los costados, mirando al frente de la kata |
| 02 | Rei inicial reverencia | 1500 | +6.17 | 3:00 (−90°) | Inclina el tronco 30° con los brazos colgando rectos |
| 03 | Rei inicial se incorpora | 800 | +6.17 | 3:00 (−90°) | Vuelve a estar de pie |
| 04 | Yoi | 1200 | +6.17 | 3:00 (−90°) | Postura de preparación, brazos a los lados |
| 05 | Ryote yoko-uke | 700 | +6.17 | 3:00 (−90°) | Bloqueo doble hacia ambos lados desde el centro |
| 06 | Hikite | 600 | +6.17 | 3:00 (−90°) | Los dos puños recogidos en la cintura |
| 07 | A1 Gedan-barai izq. | 700 | +4.03 | 3:00 (−90°) | Avanza en zenkutsu y bloquea (Gedan-barai izq.) |
| 08 | A1 Gyaku-zuki | 450 | +4.03 | 3:00 (−90°) | Puñetazo medio con el brazo contrario a la pierna adelantada |
| 09 | A2 Age-uke der. | 700 | +0.63 | 3:00 (−90°) | Avanza en zenkutsu y bloquea (Age-uke der.) |
| 10 | A2 Gyaku-zuki | 450 | +0.63 | 3:00 (−90°) | Puñetazo medio con el brazo contrario a la pierna adelantada |
| 11 | A3 Shuto-uke izq. | 700 | -2.77 | 3:00 (−90°) | Avanza en zenkutsu y bloquea (Shuto-uke izq.) |
| 12 | A3 Gyaku-zuki | 450 | -2.77 | 3:00 (−90°) | Puñetazo medio con el brazo contrario a la pierna adelantada |
| 13 | A4 Oi-zuki der. | 700 | -6.17 | 3:00 (−90°) | Avanza y golpea con el brazo del lado de la pierna adelantada |
| 14 | A4 Zuki izq. | 450 | -6.17 | 3:00 (−90°) | Segundo puñetazo, con el brazo contrario |
| 15 | Tenkan (giro 180°) | 900 | -6.17 | 9:00 (+90°) | Se junta y gira para volver por la misma línea |
| 16 | B1 Gedan-barai izq. | 700 | -4.03 | 9:00 (+90°) | Avanza en zenkutsu y bloquea (Gedan-barai izq.) |
| 17 | B1 Gyaku-zuki | 450 | -4.03 | 9:00 (+90°) | Puñetazo medio con el brazo contrario a la pierna adelantada |
| 18 | B2 Age-uke der. | 700 | -0.63 | 9:00 (+90°) | Avanza en zenkutsu y bloquea (Age-uke der.) |
| 19 | B2 Gyaku-zuki | 450 | -0.63 | 9:00 (+90°) | Puñetazo medio con el brazo contrario a la pierna adelantada |
| 20 | B3 Shuto-uke izq. | 700 | +2.77 | 9:00 (+90°) | Avanza en zenkutsu y bloquea (Shuto-uke izq.) |
| 21 | B3 Gyaku-zuki | 450 | +2.77 | 9:00 (+90°) | Puñetazo medio con el brazo contrario a la pierna adelantada |
| 22 | B4 Oi-zuki der. | 700 | +6.17 | 9:00 (+90°) | Avanza y golpea con el brazo del lado de la pierna adelantada |
| 23 | B4 Zuki izq. | 450 | +6.17 | 9:00 (+90°) | Segundo puñetazo, con el brazo contrario |
| 24 | Heiko hikite | 700 | +6.17 | 9:00 (+90°) | Se junta en el punto de partida |
| 25 | Yame | 1500 | +6.17 | 3:00 (−90°) | Vuelve a la postura de preparación, mirando como al empezar |
| 26 | Rei final firmes | 900 | +6.17 | 3:00 (−90°) | De pie, pies juntos y brazos a los costados, mirando al frente de la kata |
| 27 | Rei final reverencia | 1500 | +6.17 | 3:00 (−90°) | Inclina el tronco 30° con los brazos colgando rectos |
| 28 | Rei final se incorpora | 800 | +6.17 | 3:00 (−90°) | Vuelve a estar de pie |

## Límites

- El modelo no tiene manos ni muñecas: el shuto-uke no se distingue de otro bloqueo, los puños no se cierran y el saludo con la mano sobre el puño no se puede hacer.
- La reverencia inclina el tronco como una pieza rígida alrededor de la cintura: no hay columna que se curve, la pelvis no retrocede y la cabeza no cabecea aparte.
- Los pies se deslizan al avanzar (el cuerpo se mueve por interpolación, no pisa de verdad), y el giro se hace sobre el eje de la cabeza, no sobre un pie.
- La interpolación entre pasos es exponencial, no lineal; los 450 ms de los puñetazos son un compromiso entre que se vea el golpe y que no se atropelle.
- No hay kiai, mirada ni expresión facial en los pasos.
