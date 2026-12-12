# Documentación · índice

La documentación está **organizada como el menú de la aplicación**: una carpeta por lado de la interfaz y una spec por pestaña, para encontrar cualquier funcionalidad y comprobar que ninguna se queda sin documentar. El **estado y el orden de trabajo** están en [ROADMAP.md](ROADMAP.md) (única fuente de verdad); el resumen de uso y de código, en el [README](../README.md) del proyecto. Última revisión: 2026-12-06.

Estados: ✅ hecho · 🔶 en curso · 📝 propuesta o diseño (sin código) · 📚 referencia o histórico.

## Cómo está organizado

```
docs/
├─ README.md            este índice
├─ FEATURES.md          matriz de trazabilidad (generada): pestaña → secciones → spec, y módulo de src → documentos
├─ ROADMAP.md           estado y orden de trabajo
├─ izquierda/           la barra izquierda: los personajes
│  ├─ elenco/           Avatares
│  ├─ avatar/           Rostro · Cuerpo · Ropa · Emociones · Posturas (y los datos de karate en posturas/)
│  └─ ajustes/          Ajustes (la rueda: Cuenta)
├─ derecha/             la barra derecha: todo lo que no es un personaje
│  ├─ mundo/            Entorno · Objetos · Cámara (y el catálogo de escenarios listos)
│  └─ produccion/       Acciones · Secuencias · Guion (y combate y producción de vídeo, propuestas)
├─ transversal/         lo que no es una pestaña: interfaz, menú Archivo y formatos, lienzo y teclado, coordenadas,
│                       despliegue, multijugador, arquitectura y backend, FLAME
└─ historico/           specs superadas
```

**Regla:** una pestaña de la interfaz = una spec con su cabecera «Pestaña `id`» y una sección «Interfaz» que lista **todas** sus secciones. El comprobador lo verifica: `python tools/docs/comprobar_docs.py` (y `--escribir` regenera [FEATURES.md](FEATURES.md)).

## Barra izquierda (los personajes)

| Grupo | Pestaña | Spec | Estado |
|---|---|---|---|
| Elenco | Avatares | [izquierda/elenco/avatares.md](izquierda/elenco/avatares.md) | ✅ |
| Avatar | Rostro | [izquierda/avatar/rostro.md](izquierda/avatar/rostro.md) (formas de cabeza: [tipos_de_cabeza.md](izquierda/avatar/tipos_de_cabeza.md)) | ✅ |
| Avatar | Cuerpo | [izquierda/avatar/cuerpo.md](izquierda/avatar/cuerpo.md) | ✅ |
| Avatar | Ropa | [izquierda/avatar/ropa.md](izquierda/avatar/ropa.md) | ✅ |
| Avatar | Emociones | [izquierda/avatar/emociones.md](izquierda/avatar/emociones.md) | ✅ |
| Avatar | Posturas | [izquierda/avatar/posturas.md](izquierda/avatar/posturas.md) (karate: [golpes_de_puno](izquierda/avatar/posturas/golpes_de_puno.md), [patadas](izquierda/avatar/posturas/patadas.md), [kata_ananku](izquierda/avatar/posturas/kata_ananku.md)) | ✅ |
| Ajustes | Ajustes (Cuenta) | [izquierda/ajustes/ajustes.md](izquierda/ajustes/ajustes.md) | ✅ |
| Avatar | Voz | *(llegará con la producción de vídeo)* | 📝 [produccion_de_video.md](derecha/produccion/produccion_de_video.md) |

## Barra derecha (todo lo demás)

| Grupo | Pestaña | Spec | Estado |
|---|---|---|---|
| Mundo | Entorno | [derecha/mundo/entorno.md](derecha/mundo/entorno.md) y [fondos_parametricos.md](derecha/mundo/fondos_parametricos.md); escenas listas: [escenarios_listos.md](derecha/mundo/escenarios_listos.md) | ✅ salvo E6 |
| Mundo | Objetos | [derecha/mundo/objetos.md](derecha/mundo/objetos.md) | ✅ |
| Mundo | Objetos: montaje sin gravedad, formas curvas y piezas de ejemplo | [derecha/mundo/formas_curvas_y_montaje.md](derecha/mundo/formas_curvas_y_montaje.md) | 📝 |
| Mundo | *(propuesta)* | [derecha/mundo/fisica_y_efectos.md](derecha/mundo/fisica_y_efectos.md) (relieve, gravedad, cañón) | 📝 |
| Mundo | Cámara | [derecha/mundo/camara.md](derecha/mundo/camara.md) | ✅ |
| Producción | Acciones | [derecha/produccion/acciones.md](derecha/produccion/acciones.md) (caminar, correr, saltar y catálogo de acciones previstas) | 🔶 |
| Producción | Secuencias | [derecha/produccion/secuencias.md](derecha/produccion/secuencias.md) | ✅ |
| Producción | Guion | [derecha/produccion/guion.md](derecha/produccion/guion.md) | ✅ G1–G2; falta G3 |
| Mercado | Mercado | [derecha/mercado/mercado.md](derecha/mercado/mercado.md) (interfaz; diseño en [transversal/mercado.md](transversal/mercado.md)) | ✅ M1 |
| Producción | *(propuestas)* | [produccion_de_video.md](derecha/produccion/produccion_de_video.md) (varios actores, voz, música), [combate.md](derecha/produccion/combate.md) | 📝 |

## Transversal (lo que no es una pestaña)

| Tema | Documento | Estado |
|---|---|---|
| Organización de la interfaz (grupos, barra de iconos) | [transversal/interfaz.md](transversal/interfaz.md) | ✅ I1–I4 |
| Menú ☰ Archivo y **formatos `.json`** | [transversal/archivo.md](transversal/archivo.md) | ✅ |
| Lienzo, botones del lienzo, aleatorio y teclado | [transversal/lienzo.md](transversal/lienzo.md) | ✅ |
| Coordenadas, suelo y anclaje | [transversal/coordenadas.md](transversal/coordenadas.md) | ✅ |
| Despliegue en un VPS y biblioteca de la nube | [transversal/despliegue.md](transversal/despliegue.md) | ✅ D0; 📝 D1 |
| Plataforma en la nube: mundos, mercado, visitas, ampliación | [transversal/plataforma.md](transversal/plataforma.md) | 📝 |
| Modelo de datos en la nube: cliente ligero, formatos internos y series | [transversal/modelo_de_datos_en_la_nube.md](transversal/modelo_de_datos_en_la_nube.md) | 📝 |
| Economía: tokens de un solo sentido | [transversal/economia.md](transversal/economia.md) | 📝 |
| Conflicto entre mundos: atacar, destruir, defender, cooperar | [transversal/conflicto_entre_mundos.md](transversal/conflicto_entre_mundos.md) | 📝 |
| Multijugador | [transversal/multijugador.md](transversal/multijugador.md) | 📝 |
| Asistente de IA con clave propia (BYOK) y agente de herramientas | [transversal/asistente_ia.md](transversal/asistente_ia.md) | 📝 |
| Inventario del jugador en el servidor (hecho) | [transversal/inventario.md](transversal/inventario.md) | ✅ |
| Cuentas con correo y Google, recuperar clave, base de datos y dónde viven los objetos | [transversal/cuentas_y_datos.md](transversal/cuentas_y_datos.md) | 📝 |
| Aplicación de administración local (nunca se sube al servidor): cuentas, sistema, objetos y auditoría | [transversal/administracion.md](transversal/administracion.md) | 📝 |
| Identidad visual: color, tipografía, forma y movimiento (base: página de inicio) | [transversal/identidad_visual.md](transversal/identidad_visual.md) | 📝 |
| Idiomas: sistema multilingüe nativo (un idioma = un JSON) | [transversal/idiomas.md](transversal/idiomas.md) | 📝 |
| Móvil: aplicación propia y límites de la web | [transversal/movil.md](transversal/movil.md) | 📝 |
| Página de inicio: escaparate vivo, idiomas, entrada y cuentas | [transversal/pagina_de_inicio.md](transversal/pagina_de_inicio.md) | ✅ página; 📝 cuentas |
| Mercado: modelos, ejemplares con número de serie y composiciones (diseño 2026-12-12) | [transversal/mercado.md](transversal/mercado.md) | 📝 |
| Creaciones con código, blueprints, materiales y misiones (diseño) | [transversal/creaciones_y_misiones.md](transversal/creaciones_y_misiones.md) | 📝 |
| Arquitectura, backend y contratos | [transversal/arquitectura.md](transversal/arquitectura.md), [b0_puente_ws.md](transversal/b0_puente_ws.md) | 📝 |
| Avatar FLAME | [transversal/proyecto_flame.md](transversal/proyecto_flame.md) | 📝 |
| Primera idea de los escenarios de fondo | [historico/escenarios_fondo.md](historico/escenarios_fondo.md) | 📚 superada |

## Cómo escribir o actualizar una spec

Cabecera con **Estado y fecha**, **Pestaña `id`** (si es de una pestaña), panel y código, y **Criterio de aceptación**; después **Interfaz: secciones de la pestaña**, el modelo de datos, cómo funciona, los **límites**, las **decisiones** y lo **pendiente**. Lo implementado lleva los valores reales del código; lo propuesto se marca como tal. Al cerrar una tarea: actualizar la spec, el roadmap, el README y `CLAUDE.md`, y pasar `tools/docs/comprobar_docs.py` (skill `documentar`). `docs/SSH/` (datos del servidor) no se sube al repositorio ni al despliegue.
