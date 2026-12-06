# Spec — Cuerpo paramétrico y articulado

> **Estado: hecho (revisada el 2026-12-06).** Pestaña `body2` · panel `panels/BodyTab.jsx` · código en `Body2.jsx`. Sustituye a la spec original del MVP (un busto de revolución de seis parámetros con cuello, hombros y camisa de color), que quedó superada: el cuerpo es hoy un maniquí articulado completo en `src/Body2.jsx`. `Body.jsx` y `Body1.jsx` son versiones anteriores que ningún archivo importa. Los valores de esta spec son los del código (`state/avatarState.js` → `makeDefaults`, `panels/BodyTab.jsx`, `panels/PosturesPanel.jsx`).

El cuerpo cuelga de la cabeza (`head.bottom`, el punto de la barbilla de `makeHead`) y se compone de piezas paramétricas; la ropa es una copia inflada de esas mismas piezas. Todo se mide en las unidades de la cabeza (esfera de radio ≈ 1). La spec de movimiento está en [acciones.md](../../derecha/produccion/acciones.md) (caminar, correr, saltar) y la del suelo y los ejes en [coordenadas.md](../../transversal/coordenadas.md).

---

## Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Torso** | Hombros, pecho, cintura y caderas (ancho y profundidad), largo del torso, cuello y volumen de extremidades |
| **Volumen** | Busto (fem.), Pectoral (masc.), Glúteos y Abdomen |
| **Brazos** | Brazo superior y Antebrazo (largo y grosor) |
| **Piernas** | Muslo y Tibia (largo y grosor) |

Los valores y rangos están en §2.

## 1. Geometría

- **Tronco, cuello, pelvis y volúmenes:** `loft` de secciones elípticas independientes por nivel (cada nivel tiene altura `y` y semiejes `rx`, `rz`; se subdivide con interpolación lineal). Se usa para el torso superior, el torso inferior y la cadera.
- **Extremidades:** tubos de revolución (`lathe`) de radios por tramo; las uniones (hombro, codo, cadera, rodilla, tobillo) se tapan con esferas. **No hay huesos ni piel continua.**
- **Volúmenes opcionales:** busto (dos esferas), pectoral (dos), glúteos (dos), abdomen (una); cada uno con sus parámetros (§2).
- **Pie:** cuatro puntos de suela (talón, bola, dedos y punta; `SOLE_PTS`) sirven para hallar el punto más bajo; el calzado (`SHOES`) y las botas son tubos y copias infladas.
- **Ropa** (`clothes.js`: `TOPS`, `BOTTOMS`, `SHOES`): copias infladas de las piezas del cuerpo, dentro de los mismos grupos articulados, de modo que siguen todo movimiento. La sastrería (`garmentP`) ajusta cada prenda.

## 2. Parámetros de forma (pestaña Cuerpo)

Estado del avatar; se guardan en el archivo de avatar.

| Grupo | Clave | Rango | Defecto | Qué hace |
|---|---|---|---|---|
| Torso | `shoulderW` / `shoulderD` | 0,45–1,10 / 0,15–0,60 | 0,75 / 0,38 | ancho y profundidad de hombros |
| | `chestD` | 0,20–0,65 | 0,42 | profundidad del pecho |
| | `waistW` / `waistD` | 0,30–0,80 / 0,12–0,50 | 0,44 / 0,26 | cintura |
| | `hipW` / `hipD` | 0,40–0,90 / 0,15–0,60 | 0,65 / 0,38 | caderas |
| | `torsoLen` | 0,50–1,30 | 0,85 | largo del torso |
| | `neckLen` | 0,10–0,35 | 0,22 | largo del cuello |
| | `bodyType` | 0–1 | 0,40 | volumen de las extremidades (delgado → ancho) |
| Busto | `bustSize`, `bustSag`, `bustSep`, `bustHeight` | 0–1 | 0, 0, 0,5, 0,5 | tamaño, caída, separación, posición |
| Pectoral | `pectSize` | 0–1 | 0 | tamaño |
| Glúteos | `glutSize`, `glutRound`, `glutSep`, `glutHeight` | 0–1 | 0, 0,5, 0,5, 0,5 | tamaño, forma, separación, posición |
| Abdomen | `bellySize`, `bellyLow` | 0–1 | 0 | tamaño y caída |
| Brazos | `upperArmLen` / `upperArmThick` | 0,40–1,40 / 0,40–2,00 | 0,90 / 1 | brazo superior |
| | `forearmLen` / `forearmThick` | 0,30–1,20 / 0,40–2,00 | 0,80 / 1 | antebrazo |
| Piernas | `thighLen` / `thighThick` | 0,80–2,50 / 0,40–2,00 | 1,50 / 1 | muslo |
| | `shinLen` / `shinThick` | 0,60–2,00 / 0,40–2,00 | 1,30 / 1 | tibia |

El **sexo del rostro** (`sex`, −1 a 1) pertenece a la cabeza (`sexMorph.js`) y no al cuerpo; los volúmenes se eligen a mano.

## 3. Articulaciones y postura

Las articulaciones (hombro, codo, cadera, rodilla, tronco, cabeza) y sus rangos, claves y formato de archivo se describen en [posturas.md](posturas.md) (pestaña Posturas); aquí solo importa que la **jerarquía de grupos** de `Body2.jsx` es la que mueven esos parámetros y la que siguen la ropa y el anclaje: pelvis → cadera → (giro de pierna) → rodilla → pie; tronco superior → hombro → (giro de brazo) → codo, con el cuello y la cabeza sobre el tronco. Una capa de marcha, de salto o de saludo se mezcla sobre la postura ([acciones.md](../../derecha/produccion/acciones.md)).

## 4. Anclaje al suelo y a los objetos

Cinemático, sin motor de física. Cada fotograma se calcula cuánto hay que subir o bajar al avatar (el grupo `anchorRef` que posee `Face`) para que ningún punto de contacto quede por debajo de su soporte:
- puntos de las suelas de los dos pies (`SOLE_PTS`);
- esferas de contacto de pelvis, muslos, rodillas, pantorrillas y hombros;
- el soporte de cada punto es el suelo (`groundY`) o la cara superior de un objeto (`supportFn`, de `supports.js`).
Los brazos no sostienen el cuerpo: si codo o antebrazo atraviesan el soporte, el hombro los separa lateralmente. Con esto el avatar se sienta, se sube a un objeto o sube una escalera sin animación especial (la altura la da el soporte).

## 5. Límites

- Sin huesos ni piel continua: las uniones se tapan con esferas y las deformaciones extremas (flexiones cerradas, torsiones máximas) se ven como piezas que se solapan.
- El avatar **no tiene manos ni dedos**: de ahí que los golpes de mano abierta no se incluyan (ver [golpes_de_puno.md](posturas/golpes_de_puno.md)).
- La cabeza y los rasgos son independientes del cuerpo (otra spec: [tipos_de_cabeza.md](tipos_de_cabeza.md)); no hay más tipos de cuerpo que los que salen de los parámetros.
- Las extremidades no se estiran por proporciones (solo largo y grosor por tramo).

## 6. Criterios de aceptación visual

1. El cuello conecta sin hueco ni intersección con la barbilla de las 10 formas de cabeza.
2. Cada parámetro de §2 cambia visiblemente la forma y ninguno rompe la malla en su rango.
3. Con la ropa puesta, ninguna prenda atraviesa el cuerpo en las posturas de §3.
4. Los pies tocan el suelo en reposo, en neko-ashi, en mae-geri y con piernas largas (skill `verificar-visual`).
