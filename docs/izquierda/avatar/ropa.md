# Spec — Ropa (pestaña **Ropa**, grupo Avatar, barra izquierda)

> **Estado: hecho (2026-12-06).** Pestaña `clothes` · panel `panels/ClothesTab.jsx` (+ `OutfitFile.jsx`) · catálogo en `clothes.js` (`TOPS`, `BOTTOMS`, `SHOES`, `OUTFIT_PRESETS`, `TOP_CTRL`, `BOTTOM_CTRL`, `resolveTop`, `resolveBottom`) · dibujo en `Body2.jsx` · archivo en `state/outfitFile.js`. Esta spec reúne lo que antes estaba solo en el README.

**Criterio de aceptación:** el usuario viste al avatar con un conjunto o prenda a prenda, ajusta cada prenda (holgura, largo, mangas, cuello, abertura, botones), cambia calzado, cinturón y colores, y la ropa sigue cualquier postura sin atravesar el cuerpo en uso normal; el vestuario se guarda y se carga aparte del avatar.

## 1. Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Guardar / cargar ropa** | `↓ Guardar` / `↑ Cargar` (y «☁ Biblioteca» en la aplicación desplegada); también en el menú ☰ Archivo |
| **Conjuntos** | Karategi, Deporte, Casual, Quitón, Peplo, Túnica corta, Túnica larga y Desnudo: rellenan prendas, calzado, cinturón y colores de una vez |
| **Sastrería** | Prenda por prenda (arriba y abajo) con sus parámetros, color y «Restablecer prenda» |
| **Calzado** | Descalzo, Zapatillas, Botas, Sandalias; color |
| **Cinturón** | Sin cinturón / Con cinturón; color |

## 2. Cómo funciona

- **Catálogo:** arriba (chaqueta karategi, camiseta, manga larga, sin mangas, camisa, chaleco, saco, abrigo, quitón, peplo, túnicas), abajo (pantalón karategi, pantalón, ajustado, campana, bombacho, pirata, corto), calzado (zapatillas, botas, sandalias), cinturón opcional y **un color por prenda** (todas las prendas de una misma zona comparten el color). Estado: `topWear`, `bottomWear`, `shoes`, `beltOn`, `clothColor`, `pantsColor`, `shoeColor`, `beltColor`, `buttonColor` y `garmentP`, guardados en el `.json` del avatar.
- **Cómo se dibuja:** copias infladas de las piezas del cuerpo dentro de los mismos grupos articulados (`Body2.jsx`), así que siguen cualquier postura.
- **Sastrería** (estado `garmentP[id]`, solo lo modificado; «Restablecer prenda» vuelve a los valores de fábrica). Al elegir una prenda se pone y aparecen sus parámetros:
  - arriba: holgura del torso, entallado, largo, cuello alto, hombros al aire, largo de manga (0 sin, 1 codo, 2 muñeca) y holgura en hombro y puño;
  - abajo: holgura de cadera, largo (1 rodilla, 2 tobillo), holgura en el muslo y boca de la pernera;
  - a los de arriba se suman **cuello** (altura y doblado, de cuello alto a cuello de camisa), **abertura delantera** (profundidad y anchura, en V) y **botones** (número y color); la abertura recorta la malla de la prenda y los botones se colocan sobre la línea central. Existe también «Saco abierto».
- **Túnicas griegas** (`tunic` «quitón» y `peplos`; falda y sobrepliegue en `Body2.jsx`; sandalias en `SHOES`): prendas **de una pieza**: el torso (con mangas cortas o de casquete, cuello y entallado) más una **falda** que cuelga de la cintura, sigue a la pelvis y baja hasta la rodilla o el tobillo, y un **sobrepliegue** (una segunda capa corta sobre el pecho, en el peplo). Tres deslizadores en la sastrería: largo de la falda (0 sin, 1 rodilla, 2 tobillo), vuelo y sobrepliegue. Variantes **rectas**: «Túnica corta» (`tunicShort`) y «Túnica larga» (`tunicLong`, hasta media pantorrilla), con caída casi recta, torso holgado, mangas anchas, cuello amplio, una **bolsa de tela sobre el cinturón** (`blouse`) y un **ribete en el bajo** (`trim`). Se combina con el cinturón y las sandalias; los pantalones se pueden poner debajo.
- **Guardar la ropa aparte** (`state/outfitFile.js`, `panels/OutfitFile.jsx`): archivo `{ v: 1, type: 'outfit', name, outfit }` con prendas, ajustes de sastrería (`garmentP`), calzado, cinturón y colores; se valida contra los catálogos al cargar y **reemplaza todo el vestuario** del avatar. Ver [archivo.md](../../transversal/archivo.md).
- **Guion:** `avatar.outfit` cambia la ropa con un conjunto (Karategi, Deporte, Casual, Desnudo) o al azar con colores ([guion.md](../../derecha/produccion/guion.md)).

## 3. Límites

- Tubos de revolución: sin solapas cruzadas, bolsillos ni ojales; el cuello es un cono sin forma de pico; la abertura deja ver la piel o el cuerpo, no una prenda interior; los bordes de la abertura son ligeramente dentados.
- Tela **rígida**, sin pliegues ni caída; la zona de la cadera se ve algo facetada; sin verificar con patadas altas. El abrigo largo deja un escalón sobre la cadera y no considera el busto ni el abdomen.
- **Falda de las túnicas:** rígida; cuanto más larga, más ancha de delante a atrás para dejar pasar las piernas al caminar (el peplo se ve como una campana, más un vestido que una túnica); con poses extremas (patadas altas, sentarse) las piernas pueden atravesarla; la falda recta es una columna ligeramente cónica, no una tela rectangular.
- **No existen** exómide (un solo hombro), manto ni capa: necesitan tela que caiga.

## 4. Pendiente

- Verificar la ropa con las posturas de karate extremas (patadas altas) y al sentarse.
- Más conjuntos (histórico, deportivo) según las escenas ([escenarios_listos.md](../../derecha/mundo/escenarios_listos.md) usa vestuario por escena en las grabaciones).
