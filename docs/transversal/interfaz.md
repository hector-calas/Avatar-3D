# Spec — Organización de la interfaz (barras laterales y pestañas)

> **Estado: I1–I3 hechas (2026-12-06, rama `feature/interfaz`); falta la sección Voz (con P1) y decidir los nombres definitivos.** Recoge el análisis de la interfaz actual y la reorganización acordada en la conversación: **la barra izquierda es para los personajes y la derecha para todo lo demás**. No cambia ninguna función; solo dónde está cada cosa y cómo se agrupa. Los nombres de pestaña y grupo son una propuesta y se pueden cambiar (§5).

**Criterio de aceptación:** cualquier control de la aplicación se encuentra con un camino corto y predecible (grupo → pestaña → sección), cada pestaña pertenece a un solo lado según una regla simple, y la estructura aguanta que la derecha crezca con las funciones de producción (diálogos, música, línea de tiempo) sin tocar la izquierda.

## 1. Cómo es hoy

- **Barra izquierda** (8 pestañas, `LEFT_TABS` en `App.jsx`): Rostro, Cuerpo, Ropa, Avatares, Escena, Objetos, Cámara, Guion.
- **Barra derecha** (4 pestañas, `RIGHT_TABS`): Emociones, Posturas, Acciones, Secuencias.
- **Jerarquía real:** pestaña → sección (acordeón, una abierta a la vez, unas 59 en total) → a veces un **tercer nivel**, resuelto de formas distintas:
  - subpestañas dentro de una sección (narices Orgánicas / Pirámides; categorías del catálogo de Objetos);
  - subgrupos con título (`fine-title`): Cuerpo → Volumen, Brazos, Piernas; Posturas → Brazos, Piernas;
  - desplegables propios: «☁ Biblioteca» junto a cada «Cargar»;
  - el menú **☰ Archivo**, ventana aparte con su propia agrupación (Avatar, Postura, Secuencia, Escena, Ropa, Emoción).
- **Lo que no tiene lógica hoy:** Emociones y Posturas editan al avatar pero están a la derecha; Escena, Objetos, Cámara y Guion (que no son personajes) están a la izquierda junto a Rostro y Cuerpo.

## 2. Regla de la propuesta

| Lado | Contiene | Pregunta que responde |
|---|---|---|
| **Izquierda** | Todo lo que define a un personaje: quién está en escena, su aspecto, su emoción, su postura, su voz | «¿Cómo es y qué hace este personaje?» |
| **Derecha** | Todo lo que no es un personaje: el mundo, el movimiento en el tiempo, el guion y la producción | «¿Dónde ocurre y cómo se cuenta?» |

Las dos barras se pueden ver **a la vez**: se define una postura a la izquierda y se añade a una secuencia a la derecha sin cambiar de pestaña.

## 3. Estructura propuesta

```
IZQUIERDA (los personajes)                 DERECHA (todo lo que no es un personaje)
ELENCO   Avatares                          MUNDO       Entorno · Objetos · Cámara
         (Reparto, Posición, Cargar)       PRODUCCIÓN  Acciones · Secuencias · Guion
AVATAR   Rostro · Cuerpo · Ropa                        y, más adelante: Diálogo · Música · Exportar
         Emociones · Posturas · Voz
```

| Grupo | Pestaña | Sale de | Notas |
|---|---|---|---|
| Elenco | **Avatares** | pestaña Avatares | Secciones: Reparto, Posición (con las coordenadas y la altura de la cabeza) y Cargar avatar nuevo. Va **primero**: se elige a quién se edita antes de editarlo. |
| Avatar | Rostro, Cuerpo, Ropa | igual | |
| Avatar | Emociones, Posturas | **derecha → izquierda** | Editan al avatar seleccionado. |
| Avatar | **Voz** | nueva | Qué voz, velocidad y tono tiene el avatar: un rasgo del personaje, como la cara (ver [produccion_de_video.md](../derecha/produccion/produccion_de_video.md)). |
| Mundo | **Entorno** | pestaña Escena | Piso, luz, fondo y guardar o cargar la escena. Se renombra para no chocar con «escenario» y «escena» (§5). |
| Mundo | Objetos, Cámara | **izquierda → derecha** | |
| Producción | Acciones, Secuencias | derecha | Acciones es hoy el control manual del avatar seleccionado; pasa a ser el **ensayo en vivo** (§4). |
| Producción | Guion | **izquierda → derecha** | Centro de la producción. |
| Producción | Diálogo, Música, Exportar | nuevas | Ver [produccion_de_video.md](../derecha/produccion/produccion_de_video.md). |

Resultado actual: 6 pestañas a cada lado (Avatares, Rostro, Cuerpo, Ropa, Emociones, Posturas | Entorno, Objetos, Cámara, Acciones, Secuencias, Guion), antes de las nuevas.

## 3 bis. Barra de iconos (I4, hecha 2026-12-06)

Con los rótulos de texto (I2) los tres niveles (grupo, pestaña, sección) se parecían demasiado: todo era texto en mayúsculas pequeñas y las pestañas descuadraban la rejilla. Se sustituyó la barra de pestañas de texto por una **barra de iconos al borde exterior de cada lado** (patrón de VS Code, Blender o Figma):
- **Componentes comunes de los paneles:** `ui/Section.jsx` (acordeón), `ui/Slider.jsx` (`Slider`, `AvatarSliders`) y `ui/Chips.jsx` (`CatalogChips`, `ColorRow`); el punto de entrada es `main.jsx`.
- **Barra** (`ui/IconRail.jsx`, 44 px): un icono por pestaña (`ui/Icons.jsx`, trazos propios en el estilo de Lucide, sin dependencias), separadores finos entre grupos y, arriba, el botón de plegar. Cada icono es un `role="tab"` con el nombre de la pestaña como nombre accesible (`aria-label`) y un aviso «Grupo · Pestaña» al pasar el ratón; la pestaña activa lleva una marca lateral.
- **Panel** (280 px): una **cabecera** con el grupo en pequeño y el nombre de la pestaña, y debajo las secciones en acordeón. Así cada nivel se distingue por **forma** (icono → título → fila plegable) y no solo por texto.
- **Plegado:** queda la tira de 44 px **con los iconos visibles** y el botón de desplegar; elegir un icono despliega el panel en esa pestaña, y el aviso de cada icono sale hacia el lienzo. Las herramientas de grabación ocultan las barras enteras con CSS (`.sidebar { display: none }`), no plegándolas.
- **Ancho:** cada lado pasa de 290 a 324 px (44 de barra + 280 de panel, el mismo del panel anterior menos 10 px).
- **Pendiente:** abrir la primera sección de las pestañas con pocas secciones (hoy Acciones, con una sola, obliga a un clic) y renombrar las secciones que repiten el nombre de la pestaña. Se dejó fuera porque las herramientas de Python hacen clic en secciones por nombre y un acordeón abierto por defecto invertiría ese clic.

## 4. Decisiones de la propuesta

1. **Los grupos son etiquetas, no un nivel que se pulsa.** Con grupo → pestaña → sección habría tres niveles más los subgrupos de hoy; los grupos (ELENCO, AVATAR, MUNDO, PRODUCCIÓN) son separadores de la barra de iconos y el grupo aparece en pequeño sobre el título del panel. La jerarquía sigue siendo **pestaña → sección**.
2. **«Coordenadas» no es una sección propia:** es la lectura de la posición y la altura de la cabeza; se une a **Posición**.
3. **Acciones se queda a la derecha** aunque hoy actúe sobre el avatar seleccionado: transcurre en el tiempo y con varios actores será el **ensayo**; las mismas acciones (caminar, correr, saltar, hablar) serán **eventos del guion con un `target`** (ya existe en `guion.md`: posición en el reparto, `all`, `others`). Un solo contrato para el ensayo y el guion.
4. **La línea de tiempo** (G3, ver [guion.md](../derecha/produccion/guion.md)) no va en una barra lateral: es un **panel inferior ancho** bajo el lienzo, porque necesita anchura y sirve para todo lo de la derecha.
5. **Se quedan donde están:** el menú **☰ Archivo** y los botones del lienzo (↺ Base, Típico, Variado, Libre, vistas Cara / Busto / Completo / Escenario). No son de un grupo.
6. **Una spec por pestaña**, con los mismos grupos que la interfaz (ver el índice en [../README.md](../README.md)).

## 5. Nombres: choques y propuesta

| Problema | Propuesta |
|---|---|
| «Elenco» y «Reparto» son lo mismo (*cast*) | El grupo es **Elenco**; la pestaña es **Avatares**; «Reparto» queda como sección |
| «Escenarios» se confunde con «Escena», con el escenario (`STAGES`, el suelo) y con las escenas listas | Grupo **Mundo**; la pestaña de piso, luz y fondo se llama **Entorno** |
| «Producción» vs «Guion» | Grupo **Producción**; la pestaña sigue siendo **Guion** |

## 6. Viabilidad técnica y coste

No hay nada imposible; el coste es pequeño.
- Las pestañas son dos listas en `App.jsx`: mover Emociones, Posturas, Objetos, Cámara y Guion es cambiar de lista y de bloque de renderizado.
- Se añadió una barra de iconos (§3 bis) y se renombró Escena → Entorno.
- El acordeón se reinicia al cambiar de pestaña (`key={tab}`): no cambia.
- Los paneles no se tocan; las barras se pueden plegar como hoy.
- Ancho: la izquierda tiene ~290 px y 4 pestañas por fila; con rótulos de grupo hay que probar que no desborda.
- Hay que actualizar README (Interfaz), roadmap, capturas y las instrucciones de verificación visual.
- **Las herramientas de Python dependen de los nombres de pestaña y de la barra** (`tools/grabar_toma.py`, `tools/grabar_construcciones.py`, `tools/escenarios/vista_previa.py` buscan `role=tab` por nombre y `aside.sidebar-left` / `aside.sidebar-right`): se actualizaron con I1 (Escena → Entorno; Cámara, Objetos, Guion y Entorno ahora en `sidebar-right`). Cualquier cambio futuro de nombres o de lado obliga a revisarlas.

## 7. Fases

| Fase | Contenido | Criterio |
|---|---|---|
| **I0** | Documentar (esta spec) y acordar nombres | Hecho (nombres provisionales, §5) |
| **I1** | Mover pestañas entre barras y renombrar, sin rótulos de grupo | **Hecho.** Todo sigue funcionando; Ctrl+Z, G y Z siguen activos en la pestaña Objetos y el teclado de caminar no cambia |
| **I2** | Rótulos de grupo en la barra de pestañas | **Hecho** (primero como rótulos de texto, sustituidos en I4 por la barra de iconos de §3 bis) |
| **I3** | Unir Posición y Coordenadas; sección Voz cuando exista (P1) | **Hecho lo primero:** una sola sección «Posición y coordenadas» (los controles de X, Y y giro, Centrar, y la lectura de Z de la cabeza y del suelo; se quitó la lectura repetida de X e Y). Voz queda para P1 |

## 8. Preguntas abiertas

- ¿**Acciones** a la izquierda (actúa sobre el avatar seleccionado) o a la derecha (tiempo)? Se propone la derecha por el ensayo con varios actores; es discutible.
- ¿Entorno / Mundo son los nombres definitivos?
- ¿Cómo se ve la derecha con 9 o más pestañas (Producción completa)? Se decidirá con las capturas de I2.
