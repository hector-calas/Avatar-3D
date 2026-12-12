# Matriz de funcionalidades (trazabilidad)

> **Generado** por `tools/docs/comprobar_docs.py --escribir`; no se edita a mano. Cada pestaña de la interfaz tiene una spec, y cada sección de la pestaña aparece en la «Interfaz» de esa spec. Lo que no es una pestaña (menú Archivo, lienzo, despliegue…) está en [transversal/](transversal/) y en el [índice](README.md).

Si añades una pestaña, una sección o un módulo y no lo documentas, el comprobador lo dice. Ejecútalo antes de cerrar una tarea: `python tools/docs/comprobar_docs.py`.

## Barra izquierda (los personajes)

| Pestaña | Secciones | Spec | Estado |
|---|---|---|---|
| **Avatares** (`avatars`) | Reparto · Cargar avatar nuevo · Posición y coordenadas | [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) | A0–A6 hechos (2026-12-06); escena sin avatares permitida (2026-12-08) |
| **Rostro** (`rostro`) | Sexo · Cabeza · Pelo · Peluquería · Ojos · Cejas · Boca · Nariz · Orejas · Barba / Bigote | [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md) | hecho (2026-12-06) |
| **Cuerpo** (`body2`) | Torso · Volumen · Brazos · Piernas | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md) | hecho (revisada el 2026-12-06) |
| **Ropa** (`clothes`) | Guardar / cargar ropa · Conjuntos · Sastrería · Calzado · Cinturón | [izquierda/avatar/ropa.md](izquierda/avatar/ropa.md) | hecho (2026-12-06) |
| **Emociones** (`emociones`) | Emociones · Reacciones · Control directo · JSON de la pose | [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md) | hecho (2026-12-06) |
| **Posturas** (`posturas`) | Guardar / cargar postura · Orientación · Transición · Tronco · Cadera · Cabeza · Brazos · Piernas · Posturas hechas | [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) | hecho (2026-12-06) |
| **Ajustes** (`settings`) | Seguridad · Mis datos · Cuenta · Idioma · Acerca de | [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) | hecho (2026-12-12): Cuenta, Idioma, Seguridad, Mis datos y Acerca de |

## Barra derecha (todo lo demás)

| Pestaña | Secciones | Spec | Estado |
|---|---|---|---|
| **Entorno** (`scene`) | Guardar / cargar escena · Piso · Islas del vacío · Luz · Fondo | [derecha/mundo/entorno.md](derecha/mundo/entorno.md) | implementado salvo E6 |
| **Objetos** (`objects`) | Añadir · Arsenal · En la escena · Piezas · Ficha · Registro de construcción | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) | hecho |
| **Cámara** (`camera`) | Encuadres · Cámara · Recorrido · Escena completa | [derecha/mundo/camara.md](derecha/mundo/camara.md) | hecho (2026-12-05) |
| **Acciones** (`acciones`) | Caminar, correr y saltar · Gestos · Posiciones · Girarse hacia · Ruta (ir a puntos) | [derecha/produccion/acciones.md](derecha/produccion/acciones.md) | caminar, fases 1–2 de 6 y teclado; correr y saltar hechos (secciones p |
| **Secuencias** (`secuencias`) | Todos los avatares · Reproducir · Tiempo · Pasos · Archivo | [derecha/produccion/secuencias.md](derecha/produccion/secuencias.md) | hecho (2026-12-06) |
| **Guion** (`script`) | Guion · Eventos · Archivo · Acciones | [derecha/produccion/guion.md](derecha/produccion/guion.md) | G1 (guion y reproductor) y G2 (editor por lista) hechos (2026-12-05);  |

## Módulos de `src/` y dónde se documentan

| Módulo | Documentos que lo citan |
|---|---|
| `ananku.js` | [README.md](README.md), [transversal/coordenadas.md](transversal/coordenadas.md), [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md), [izquierda/avatar/posturas/golpes_de_puno.md](izquierda/avatar/posturas/golpes_de_puno.md) … |
| `App.jsx` | [historico/escenarios_fondo.md](historico/escenarios_fondo.md), [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/b0_puente_ws.md](transversal/b0_puente_ws.md), [transversal/coordenadas.md](transversal/coordenadas.md) … |
| `AxesGizmo.jsx` | [transversal/coordenadas.md](transversal/coordenadas.md), [transversal/lienzo.md](transversal/lienzo.md) |
| `BackgroundPanel.jsx` | [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/fondos_parametricos.md](derecha/mundo/fondos_parametricos.md) |
| `backgrounds.js` | [transversal/idiomas.md](transversal/idiomas.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/fondos_parametricos.md](derecha/mundo/fondos_parametricos.md) |
| `baseScenes.js` | [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `Body.jsx` | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md) |
| `Body1.jsx` | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md) |
| `Body2.jsx` | [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/coordenadas.md](transversal/coordenadas.md), [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md), [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) … |
| `buildInfo.js` | [ROADMAP.md](ROADMAP.md), [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) |
| `buildLog.js` | [transversal/archivo.md](transversal/archivo.md), [transversal/creaciones_y_misiones.md](transversal/creaciones_y_misiones.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `cameras.js` | [derecha/mundo/camara.md](derecha/mundo/camara.md) |
| `clothes.js` | [transversal/idiomas.md](transversal/idiomas.md), [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md), [izquierda/avatar/ropa.md](izquierda/avatar/ropa.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `emotions.js` | [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/b0_puente_ws.md](transversal/b0_puente_ws.md), [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md) |
| `Face.jsx` | [historico/escenarios_fondo.md](historico/escenarios_fondo.md), [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/coordenadas.md](transversal/coordenadas.md), [transversal/multijugador.md](transversal/multijugador.md) … |
| `fallStore.js` | [ROADMAP.md](ROADMAP.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `floors.js` | [ROADMAP.md](ROADMAP.md), [transversal/idiomas.md](transversal/idiomas.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `gait.js` | [transversal/multijugador.md](transversal/multijugador.md), [derecha/mundo/fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md), [derecha/produccion/acciones.md](derecha/produccion/acciones.md) |
| `gestures.js` | [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [derecha/produccion/acciones.md](derecha/produccion/acciones.md) |
| `gravity.js` | [ROADMAP.md](ROADMAP.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md), [derecha/mundo/fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) … |
| `ground.js` | [ROADMAP.md](ROADMAP.md), [historico/escenarios_fondo.md](historico/escenarios_fondo.md), [transversal/archivo.md](transversal/archivo.md), [transversal/coordenadas.md](transversal/coordenadas.md) … |
| `hair.js` | [transversal/idiomas.md](transversal/idiomas.md), [transversal/proyecto_flame.md](transversal/proyecto_flame.md), [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md) |
| `headShapes.js` | [historico/escenarios_fondo.md](historico/escenarios_fondo.md), [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md), [izquierda/avatar/tipos_de_cabeza.md](izquierda/avatar/tipos_de_cabeza.md) |
| `home/ConfirmGate.jsx` | [ROADMAP.md](ROADMAP.md), [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md) |
| `home/GoogleButton.jsx` | [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md) |
| `home/Home.jsx` | [ROADMAP.md](ROADMAP.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) |
| `home/homeScenes.js` | [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md) |
| `home/posturas.js` | [README.md](README.md), [ROADMAP.md](ROADMAP.md), [transversal/archivo.md](transversal/archivo.md), [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md) … |
| `home/showcase.js` | [ROADMAP.md](ROADMAP.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) |
| `hullGeometry.js` | [ROADMAP.md](ROADMAP.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) |
| `i18n.js` | [ROADMAP.md](ROADMAP.md), [transversal/idiomas.md](transversal/idiomas.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) … |
| `lights.js` | [transversal/idiomas.md](transversal/idiomas.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `main.jsx` | [transversal/interfaz.md](transversal/interfaz.md) |
| `objects.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) … |
| `objectTypes/animals.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/curved.js` | [ROADMAP.md](ROADMAP.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) |
| `objectTypes/devices.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/floating.js` | [ROADMAP.md](ROADMAP.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/furniture.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/nature.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/shared.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/structures.js` | [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `objectTypes/vehicles.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `panels/ActionsPanel.jsx` | [derecha/produccion/acciones.md](derecha/produccion/acciones.md) |
| `panels/AvatarsTab.jsx` | [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) |
| `panels/BodyTab.jsx` | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md) |
| `panels/BuildLogSection.jsx` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `panels/CameraTab.jsx` | [derecha/mundo/camara.md](derecha/mundo/camara.md) |
| `panels/ClothesTab.jsx` | [izquierda/avatar/ropa.md](izquierda/avatar/ropa.md) |
| `panels/CueForm.jsx` | [derecha/produccion/guion.md](derecha/produccion/guion.md) |
| `panels/EmotionFile.jsx` | [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md) |
| `panels/EmotionsPanel.jsx` | [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md) |
| `panels/FaceTab.jsx` | [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md) |
| `panels/FileMenu.jsx` | [transversal/archivo.md](transversal/archivo.md), [transversal/lienzo.md](transversal/lienzo.md) |
| `panels/MyWorlds.jsx` | [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `panels/ObjectsTab.jsx` | [transversal/archivo.md](transversal/archivo.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `panels/OutfitFile.jsx` | [izquierda/avatar/ropa.md](izquierda/avatar/ropa.md) |
| `panels/PositionPanel.jsx` | [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) |
| `panels/PostureFile.jsx` | [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) |
| `panels/PosturesPanel.jsx` | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md), [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) |
| `panels/SceneFile.jsx` | [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `panels/SceneTab.jsx` | [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `panels/ScriptTab.jsx` | [derecha/produccion/guion.md](derecha/produccion/guion.md) |
| `panels/SequenceFile.jsx` | [derecha/produccion/secuencias.md](derecha/produccion/secuencias.md) |
| `panels/SequencePanel.jsx` | [derecha/produccion/secuencias.md](derecha/produccion/secuencias.md) |
| `panels/SettingsTab.jsx` | [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) |
| `ParametricBackground.jsx` | [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/fondos_parametricos.md](derecha/mundo/fondos_parametricos.md) |
| `parts.js` | [transversal/idiomas.md](transversal/idiomas.md), [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md), [derecha/mundo/fondos_parametricos.md](derecha/mundo/fondos_parametricos.md) |
| `reactions.js` | [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/b0_puente_ws.md](transversal/b0_puente_ws.md), [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md), [derecha/produccion/combate.md](derecha/produccion/combate.md) |
| `Root.jsx` | [ROADMAP.md](ROADMAP.md), [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) |
| `salsa.js` | [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) |
| `SceneBackground.jsx` | [ROADMAP.md](ROADMAP.md), [historico/escenarios_fondo.md](historico/escenarios_fondo.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/fondos_parametricos.md](derecha/mundo/fondos_parametricos.md) |
| `sceneClock.js` | [ROADMAP.md](ROADMAP.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `SceneObjects.jsx` | [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `script.js` | [transversal/administracion.md](transversal/administracion.md), [transversal/archivo.md](transversal/archivo.md), [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/b0_puente_ws.md](transversal/b0_puente_ws.md) … |
| `scriptActions.js` | [derecha/produccion/guion.md](derecha/produccion/guion.md) |
| `scriptArgs.js` | [transversal/idiomas.md](transversal/idiomas.md), [derecha/produccion/guion.md](derecha/produccion/guion.md) |
| `sexMorph.js` | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md), [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md) |
| `shapeGeometry.js` | [ROADMAP.md](ROADMAP.md), [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) |
| `Stage.jsx` | [ROADMAP.md](ROADMAP.md), [transversal/lienzo.md](transversal/lienzo.md), [transversal/movil.md](transversal/movil.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md) … |
| `stances.js` | [transversal/idiomas.md](transversal/idiomas.md), [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) |
| `state/account.js` | [ROADMAP.md](ROADMAP.md), [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md), [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) |
| `state/avatarState.js` | [transversal/archivo.md](transversal/archivo.md), [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/multijugador.md](transversal/multijugador.md), [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md) … |
| `state/castFile.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) |
| `state/emotionFile.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md) |
| `state/library.js` | [transversal/despliegue.md](transversal/despliegue.md) |
| `state/outfitFile.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/avatar/ropa.md](izquierda/avatar/ropa.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `state/postureFile.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) |
| `state/randomize.js` | [transversal/lienzo.md](transversal/lienzo.md) |
| `state/sceneFile.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md), [derecha/mundo/camara.md](derecha/mundo/camara.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md) … |
| `state/sequenceState.js` | [transversal/archivo.md](transversal/archivo.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md), [derecha/produccion/secuencias.md](derecha/produccion/secuencias.md) |
| `state/storage.js` | [transversal/archivo.md](transversal/archivo.md) |
| `state/useBuildLog.js` | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `state/useCameraTrack.js` | [derecha/mundo/camara.md](derecha/mundo/camara.md) |
| `state/useCastPlayer.js` | [transversal/coordenadas.md](transversal/coordenadas.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md), [derecha/produccion/secuencias.md](derecha/produccion/secuencias.md) |
| `state/useEmotions.js` | [transversal/arquitectura.md](transversal/arquitectura.md), [transversal/coordenadas.md](transversal/coordenadas.md), [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) |
| `state/useGestures.js` | [derecha/produccion/acciones.md](derecha/produccion/acciones.md) |
| `state/useInventory.js` | [ROADMAP.md](ROADMAP.md), [transversal/inventario.md](transversal/inventario.md) |
| `state/useReactionPlayer.js` | [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md), [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) |
| `state/useScriptPlayer.js` | [derecha/produccion/guion.md](derecha/produccion/guion.md) |
| `state/useWalkKeys.js` | [transversal/lienzo.md](transversal/lienzo.md), [transversal/movil.md](transversal/movil.md), [derecha/produccion/acciones.md](derecha/produccion/acciones.md) |
| `state/worlds.js` | [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `supports.js` | [ROADMAP.md](ROADMAP.md), [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md) … |
| `ui/Chips.jsx` | [transversal/interfaz.md](transversal/interfaz.md) |
| `ui/EmailBanner.jsx` | [ROADMAP.md](ROADMAP.md), [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md), [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) |
| `ui/IconRail.jsx` | [transversal/interfaz.md](transversal/interfaz.md) |
| `ui/Icons.jsx` | [transversal/interfaz.md](transversal/interfaz.md) |
| `ui/Library.jsx` | [transversal/despliegue.md](transversal/despliegue.md) |
| `ui/NoAvatar.jsx` | [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) |
| `ui/Section.jsx` | [transversal/interfaz.md](transversal/interfaz.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `ui/Slider.jsx` | [transversal/interfaz.md](transversal/interfaz.md), [izquierda/avatar/tipos_de_cabeza.md](izquierda/avatar/tipos_de_cabeza.md) |
| `useGroundDrag.js` | [transversal/lienzo.md](transversal/lienzo.md), [transversal/movil.md](transversal/movil.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
| `walls.js` | [derecha/mundo/entorno.md](derecha/mundo/entorno.md) |
| `wildIslands.js` | [ROADMAP.md](ROADMAP.md), [derecha/mundo/entorno.md](derecha/mundo/entorno.md), [derecha/mundo/fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md), [derecha/mundo/objetos.md](derecha/mundo/objetos.md) |
