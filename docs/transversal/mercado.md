# Spec — Mercado: modelos, ejemplares y composiciones

> **Estado: diseño (2026-12-12); M0, M1 y M1b hechas el mismo día (servidor, pestaña Mercado, «Mi colección», guardar lo propio en la cuenta y sin botones de archivo; faltan las islas del arsenal, «descargar mis datos» por correo y las composiciones con marcadores).** Pide el jugador (Héctor): todas las piezas, avatares, vestuario y escenas salen del **servidor**, no del ordenador del jugador; cada cosa tiene un **número de modelo**, y lo que un jugador posee son **ejemplares impresos** con **número de serie** que se pueden traspasar. Por ahora sin precio; el diseño lo prevé.
> Sustituye a la «biblioteca» actual (`state/library.js`, `ui/Library.jsx`, `datos/indice.json`), concreta la §4 de [economia.md](economia.md) y usa los códigos de diseño de [creaciones_y_misiones.md](creaciones_y_misiones.md) §1. Se apoya en [inventario.md](inventario.md) (`uid`, `creador`, `propietario`) y en [cuentas_y_datos.md](cuentas_y_datos.md).
> Se construye **por etapas** (§9). Las decisiones marcadas **(P)** son propuestas a confirmar.

## 1. Principios
1. **El servidor es la única fuente.** La aplicación nunca lee carpetas del ordenador ni `datos/`: pide al servidor. Nada entra ni sale del ordenador del jugador salvo vídeos y capturas (§1b).
2. **Igual en local que en el servidor.** Es el mismo servidor, el mismo esquema de base de datos y las mismas rutas; en local solo cambia la base (la de desarrollo) y el arranque (`iniciar.bat`). Nada de rutas especiales «de desarrollo» en el cliente (§8).
3. **Ver ≠ tener.** Todos ven el catálogo (el mercado); cada jugador **solo ve y usa lo que tiene impreso en su cuenta**.
4. **El servidor decide la propiedad.** El cliente nunca fija propietario, serie ni precio. Toda impresión y todo traspaso es una transacción del servidor, con registro.
5. **Una creación que contiene otras no las contiene: las nombra** (§5). Es lo que hace posible vender una escena sin regalar sus piezas.

## 1b. Recinto cerrado (decisión 2026-12-12)
Del juego **no sale nada** al ordenador del jugador y **no entra nada** desde él, con tres excepciones:
- **Vídeos y capturas** del propio jugador: se descargan a su PC (son el producto, no contenido editable). Si más adelante hay una **galería de vídeos** en la cuenta, también se podrán guardar allí.
- **«Descargar mis datos»** (RGPD): no es una descarga en el navegador; se **envía por correo** al correo verificado de la cuenta, y no es un formato que se pueda volver a cargar.
- **Cuenta de administrador** (decisión 2026-12-12): es una **cuenta normal con el papel `admin`**, también en el servidor. No paga por nada y puede **imprimir cualquier modelo a su cuenta** para usarlo; en todo lo demás funciona **igual que un jugador** (sin archivos). Sustituye al «taller sin cuenta» (`AVATAR3D_ADMIN`), que se retira.

Consecuencias: **desaparecen «Guardar archivo» y «Cargar archivo»** de todas las pestañas, también para el administrador; avatares, posturas, secuencias, emociones, escenas y piezas se guardan en la cuenta del servidor («Mis mundos» y colección). No hay «borradores» de fuera: lo único que se puede abrir es lo que está impreso a nombre del jugador. Así el número de serie es una garantía real (no hay copias fuera del sistema) y se cierra la entrada de datos manipulados. Hay que adaptar los lectores y escritores de `.json` actuales para que desaparezcan de la interfaz (M1); lo que hoy cargan lo cubre el importador del catálogo (§8), que es una herramienta del operador y no una función de la aplicación.

## 2. Vocabulario
| Término | Qué es | Ejemplo |
|---|---|---|
| **Modelo** | la definición publicada: un diseño con su código y versión. Vive en el catálogo | `PIE-8F3K2A` «Galeón», versión 3 |
| **Ejemplar** | una copia **impresa** de un modelo a nombre de un jugador, con su número de serie | serie `S-0000451`, del modelo `PIE-8F3K2A`, propietario `j-ab12cd34` |
| **Uso** | cada vez que el jugador pone un modelo en una escena. **No es un ejemplar nuevo** | el galeón puesto 8 veces en una escena |
| **Composición** | un modelo que depende de otros: una escena, una pieza con piezas dentro, un avatar con vestuario (§5) | escena «Batalla naval» |
| **Edición** | política de impresión del modelo: ilimitada o limitada a N (§4) | «7 de 100» |

El «código de diseño» de creaciones_y_misiones.md §1 es el **número de modelo**; el `uid` es el identificador interno del ejemplar y la **serie** es su número visible, único en todo el sistema.

## 3. Qué cambia entre tener y usar
Poseer **al menos un ejemplar** de un modelo da derecho a **usarlo tantas veces como se quiera**, en cualquier número de escenas: el ejemplar es una licencia, no una unidad física. Tener dos ejemplares del mismo modelo no permite poner más; sirve para **traspasar uno** sin perder el uso (el otro se queda). Un jugador sin ejemplares de un modelo no puede colocarlo, aunque tenga un archivo que lo contenga.
- **Excepción (P):** ediciones **limitadas** (§4) con «uso físico»: no aplicamos esa excepción en M0–M3; se estudia aparte porque exige contar usos.

## 4. Ediciones y número de serie
- **Serie:** entero global (`BIGSERIAL`), mostrado con formato `S-0000451`. Nunca se reutiliza, aunque se borre el ejemplar.
- **Ilimitada (por defecto):** se puede imprimir cualquier número de ejemplares, uno por cuenta como máximo salvo que el modelo diga lo contrario (**P**: sin duplicados por cuenta; si ya tienes uno, «Obtener» dice «Ya lo tienes»).
- **Limitada a N:** además de la serie global, cada ejemplar lleva su **número de edición** `k/N`. Al agotarse, el modelo solo se consigue por traspaso. El N lo fija el publicador y **no se puede subir** después.
- **Versiones:** un modelo publicado es **inmutable**; corregirlo crea la versión siguiente. El ejemplar apunta al modelo (no a una versión) y la aplicación usa la **última**; las escenas guardan `modelo` y `v` para poder avisar de un cambio. (P: una versión nueva es gratis para quien ya tiene un ejemplar.)

## 5. Composiciones y dependencias (el punto delicado)
Una escena, una pieza o un avatar listan en su ficha las **dependencias**: `requiere: [ { modelo, cantidad_de_usos } ]`. Se calculan solas al guardar o publicar (el servidor recorre los objetos de la escena y recoge los modelos). **Nunca se incrusta el contenido de un modelo ajeno dentro de otro archivo.**

### 5.1 Quién puede publicar una composición
Solo si cumple **las dos**:
1. El autor **tiene ejemplar de cada dependencia** (o es su autor).
2. Cada dependencia tiene la marca **`composable`** (el autor del modelo permite usarlo dentro de composiciones de otros). Por defecto sí en lo gratuito; en lo de pago lo decide su autor.

### 5.2 Qué pasa cuando otro jugador la obtiene
La ficha de una composición muestra: **«Incluye» / «Te falta»**, cada dependencia con su estado según el comprador.
| Dependencia | Qué ocurre al obtener la composición |
|---|---|
| El comprador ya la tiene | nada |
| Gratuita, ilimitada | se imprime sola, a nombre del comprador, **dentro de la misma operación** (se le dice cuáles) |
| De pago, ilimitada | se suma al total y se imprime a la vez (**paquete**); el precio del paquete es la suma de las partes (más el de la composición) — con M4 |
| De edición limitada | **no se imprime sola**: «Te falta X (7/100): consíguela por traspaso». La composición se obtiene, pero se abre con huecos hasta tener el ejemplar |

La operación es **atómica**: o se imprime todo o nada.

### 5.3 Abrir una composición con faltas
Si un jugador la abre sin tener alguna dependencia (la cedió, o es limitada): el objeto sale como **marcador** (caja gris con el nombre del modelo), el resto funciona, y un aviso lista lo que falta con el botón «Obtener». Ni se pierde la composición ni se regala la pieza.

### 5.4 Qué pasa si el autor traspasa una dependencia
La composición **no se rompe**: lo que cuenta es poseer al menos un ejemplar, y quien la compró ya recibió sus propios ejemplares (§5.2). Si el autor cede su **último** ejemplar de una dependencia, **sus** escenas se abren con marcador hasta recuperarlo. Una composición **ya publicada** sigue en el catálogo con la dependencia y sus compradores no se ven afectados.

### 5.5 Regalías (M4)
Cuando haya precio, cada dependencia de pago cobra a su autor su parte en el paquete (`reparto` en el libro de operaciones, [economia.md](economia.md) §6). Hasta entonces el campo existe y vale 0.

### 5.6 Anidamiento
Una composición puede depender de otra (la escena de la pieza del galeón). El servidor resuelve la **lista plana transitiva** de modelos; no hay límite de profundidad más allá de un máximo de 200 dependencias por composición y la prohibición de ciclos.

## 6. Datos (PostgreSQL; las tres tablas nuevas en una migración)
```
modelos      id TEXT PK            -- código de diseño: PIE-8F3K2A
             tipo                  -- avatar | outfit | piece | scene   (posture, sequence… más adelante)
             version INT, nombre, descripcion, etiquetas TEXT[]
             autor                 -- código de cuenta (o 'sistema' para los ejemplos)
             datos JSONB           -- el contenido validado (el .json de siempre)
             miniatura             -- ruta de archivo en blobs/
             edicion INT NULL      -- NULL = ilimitada; N = limitada
             impresos INT          -- cuántos se han impreso
             composable BOOL
             precio INT            -- tokens; 0 por ahora
             estado                -- borrador | publicado | retirado
             publicado BIGINT
modelo_requiere (modelo, requiere, veces)       -- dependencias, ya resueltas
ejemplares   serie BIGSERIAL PK, uid TEXT UNIQUE, modelo, propietario, edicion_n INT NULL,
             impreso BIGINT, origen             -- 'obtenido' | 'paquete' | 'traspaso' | 'admin'
traspasos    id, serie, de, a, t, motivo        -- historial; nunca se borra
```
- Los **objetos actuales** (`objetos`: islas del arsenal) pasan a ser ejemplares de un modelo `ISL-…` generado en la captura; la migración mantiene el `uid` y el propietario.
- Lo que **crea** el jugador (una pieza, una escena propias) es un modelo con `estado = borrador` y `autor = él`: aparece en su colección sin necesidad de publicarlo. Al publicarlo (M5) entra en el catálogo.
- **Borrado:** un modelo publicado no se borra, se **retira** (nadie nuevo lo obtiene; los ejemplares siguen funcionando).

## 7. API y aplicación
- `GET /api/mercado?tipo=&q=&pagina=` — catálogo publicado (público, sin cuenta; muestra si «ya lo tienes» solo con sesión).
- `GET /api/mercado/{modelo}` — ficha: datos de presentación, dependencias con estado «incluye / te falta», edición.
- `POST /api/yo/obtener` `{ modelo }` — imprime el ejemplar (y las dependencias que correspondan, §5.2). Atómico.
- `GET /api/yo/coleccion?tipo=` — mis ejemplares (el contenido, solo de los míos).
- `POST /api/yo/traspasar` `{ serie, a }` — M3.
- `GET /api/yo/modelo/{id}/datos` — el `.json` de un modelo que tengo (un ejemplar da acceso a sus datos; el catálogo público solo da la ficha y la miniatura).
- **Aplicación:** pestaña **Mercado** (cuatro secciones: Avatares, Vestuario, Piezas, Escenas, con miniatura, autor, edición y «Obtener»); los botones «☁ Biblioteca» de cada pestaña se sustituyen por **«Mi colección»** (misma lista, filtrada por tipo y solo de lo que tengo). Sin «Cargar archivo» (§1b); lo propio se guarda en la cuenta y se publica desde ahí (M5).
- **Seguridad:** el cliente nunca recibe el contenido de un modelo que no tiene (evita llevarse el archivo sin imprimir). Los límites de ritmo de las cuentas se aplican a «obtener».

## 8. Igual en local y en el servidor
- **Una sola vía de datos.** Los modelos de ejemplo viven en una carpeta del repositorio (`catalogo/<tipo>/<código>.json` con una ficha `*.ficha.json` al lado: nombre, etiquetas, autor, edición, composable) y **un único importador** (`backend/catalogo.py`, o `tools/mercado/importar.py`) los carga en la base. Se ejecuta igual contra la base local y contra la del VPS (`deploy/…` lo lanza dentro del contenedor). Las carpetas actuales (`Avatars/`, `Piezas/`, `Escena/`, `ropa/`) se migran a `catalogo/` por una herramienta, no a mano.
- **Sin `datos/indice.json` ni `preparar.ps1` copiando ejemplos** una vez hecha M1: el despliegue sube la aplicación y el servidor; el catálogo entra por el importador.
- **Administrador = papel de una cuenta** (`cuentas.papel = 'admin'`, se concede por la consola del servidor, nunca desde la interfaz). Puede imprimir cualquier modelo sin pagar y sin límite de edición (`origen = 'admin'`, queda en el registro); en todo lo demás se comporta como un jugador. Existe igual en local y en el VPS. Las herramientas de Python (`vista_previa.py`, `grabar_toma.py`) inician sesión con una cuenta admin de pruebas y usan la misma API.
- **Pruebas:** `backend/probar.py` gana un grupo de pruebas del mercado que corre igual contra local y contra una base de pruebas.

## 9. Etapas
| Etapa | Qué | Cómo se prueba |
|---|---|---|
| **M0 · base** ✅ (sin las islas) | migración con `modelos`, `modelo_requiere`, `ejemplares`, `traspasos`; importador de `catalogo/`; migrar las islas del arsenal a ejemplares; rutas de catálogo, obtener y colección; **dependencias calculadas** (aunque aún no se usen) | `probar.py`: obtener (idempotente, atómico), serie única bajo carga, colección solo de lo propio, dependencias de una escena de ejemplo |
| **M1 · interfaz** ✅ | pestaña Mercado, «Mi colección» en lugar de las bibliotecas, marcadores para lo que falta, se retira `library.js`, `Library.jsx` y `datos/` del despliegue | Playwright: jugador nuevo ve el catálogo, obtiene una pieza, la coloca; otro jugador no la ve en su colección |
| **M2 · composiciones** | publicar con dependencias, «incluye / te falta», paquete atómico, apertura con marcadores | escena con 3 piezas: comprador sin ellas → se imprimen; con una limitada → marcador y aviso |
| **M3 · traspasos** | traspasar por número de serie, historial, límite de uso al ceder el último ejemplar | A cede a B: A ya no lo tiene (o conserva el otro), B sí; historial correcto; no se puede ceder dos veces el mismo |
| **M4 · precio y ediciones limitadas** | precio en tokens, edición `k/N`, regalías a los autores de las dependencias, libro de operaciones | compra con saldo insuficiente no imprime; tirada agotada; reparto cuadra |
| **M5 · publicar jugadores** | un jugador publica una creación propia (con revisión), ficha, miniatura, retirar | publicar → aparece → otro la obtiene |

**M0 hecha (2026-12-12).** Código: migración `backend/migraciones/007_mercado.sql` (tablas de §6 y `cuentas.papel`), `backend/mercado.py` (rutas de §7, `obtener`, `resolver`) y `backend/catalogo.py` (importador y `admin <nombre>`); el catálogo de ejemplo está en `catalogo/<tipo>/` con su ficha y lo copió `tools/mercado/migrar_carpetas.py` desde `Avatars/`, `Piezas/`, `Escena/` y `ropa/` (75 modelos; las carpetas de origen siguen siendo donde escriben las herramientas de generación). Pruebas: `backend/probar_mercado.py` (importador idempotente, versiones, dependencias transitivas, obtener idempotente y atómico, tiradas limitadas, 10 jugadores a la vez sobre una tirada de 5, contenido solo con ejemplar, administrador, retirar). Convenciones que fija:
- Una composición nombra una dependencia con `{"modelo": "PIE-…"}` en cualquier parte de sus datos (`dependencias_directas`); el importador las resuelve y rechaza ciclos, más de 200 y modelos inexistentes.
- Un modelo con precio mayor que 0 da 402 a los jugadores hasta M4; el administrador no paga y no gasta la tirada.
- Un jugador no repite modelo salvo que lo reciba por traspaso (índice parcial `ejemplares_uno_por_modelo`).
- **Pendiente de M0:** migrar las islas del arsenal (`objetos`) a ejemplares de un modelo `ISL-…`. Hoy el inventario sigue por `/api/yo/inventario`; moverlo exige reescribir su «sustituir la lista entera» y se hará con M1, cuando la interfaz deje de usar las dos vías.
- Aún no hay miniaturas (`modelos.miniatura` queda vacío) ni despliegue del catálogo al VPS (el contenedor ya incluye `mercado.py` y `catalogo.py`; falta subir `catalogo/` y lanzar el importador).

**M1 hecha (2026-12-12).** Pestaña **Mercado** (grupo propio de la barra derecha, `panels/MarketTab.jsx`, spec [derecha/mercado/mercado.md](../derecha/mercado/mercado.md)) y «☁ Mi colección» en lugar de «☁ Biblioteca» para avatar, ropa, piezas y escenas (`ui/Library.jsx`, `state/market.js`); el despliegue ya no sube `Avatars/`, `Escena/`, `Piezas/` ni `ropa/` como archivos: `preparar.ps1` mete `catalogo/` en la imagen del servidor y `subir.ps1` ejecuta `catalogo.py importar` (sin probar contra el VPS). Probado con `tools/mercado/probar_interfaz.py` (Playwright: obtener una pieza, verla en «Mi colección», cargarla en la escena y que otro jugador no la vea). **Decidido dejar para después:**
- **M1b: guardar lo propio en la cuenta y sin archivos (§1b).** Tipos nuevos en el catálogo: `posture`, `sequence` y `build-log` (el antiguo `datos/` entró en `catalogo/`; `library.js` y `datos/` desaparecen del cliente y del despliegue), y solo propios `emotion` y `script`. `POST /api/yo/guardar {tipo, nombre, datos}` guarda como modelo `borrador` del jugador con un ejemplar `origen = 'creado'` (el `type` del contenido tiene que coincidir con el tipo; el avatar no lleva `type`; hasta 4 MB y 300 por cuenta); con el mismo tipo y nombre sustituye el contenido y sube la versión. `DELETE /api/yo/coleccion/{id}` borra una creación propia (no lo obtenido). En la aplicación, todos los «↓ Guardar» pasan a «☁ Guardar en mi cuenta» (`saveToAccount`, aviso `ui/SaveToast.jsx`) y todos los «↑ Cargar» desaparecen: queda «☁ Mi colección». Las escenas propias siguen en «Mis mundos»; el arsenal de islas va por `/api/yo/inventario`. Probado en `backend/probar_mercado.py` y `tools/mercado/probar_interfaz.py` (sin ningún `input[type=file]`).
- **Bajar lo de la nube (2026-12-12):** el contenido de un modelo solo sale por la API a quien tiene un ejemplar, así que para el operador hay una vía propia: la pestaña **Creaciones** de la aplicación de administración ([administracion.md](administracion.md) AD5) o `python -m backend.catalogo exportar` escriben `catalogo/<tipo>/<nombre>.json` + ficha **con el mismo código** del modelo. Importarlo después (`catalogo.py importar`) lo **publica** con ese código —también si era un borrador de un jugador—, sin duplicarlo. Así lo creado en la aplicación queda también como archivos en el repositorio (copia de seguridad y paso a catálogo oficial). Probado en `backend/probar_mercado.py` y `admin/probar.py`.
- **Pendiente de §1b:** «⬇ Descargar mis datos» sigue descargando en el navegador (debe enviarse por correo) y el modo administrador sin cuenta (`AVATAR3D_ADMIN`) aún existe: sin cuenta no se puede guardar.- **Marcadores para lo que falta** necesitan composiciones que nombren sus dependencias: llega con M2.

## 10. Límites conocidos
- Un `.json` se copia sin esfuerzo: la protección es **no entregar el contenido sin ejemplar** (§7). Quien ya lo haya visto puede quedárselo; lo que se vende es el acceso, las actualizaciones y la procedencia, no el secreto del archivo. Es un límite de cualquier mercado digital.
- Las ediciones limitadas son escasas por la serie del servidor, no por criptografía: si el servidor cae, la verdad es la base de datos y su copia ([cuentas_y_datos.md](cuentas_y_datos.md) §4).
- Las regalías y el reparto dependen de la economía (M4): hasta entonces todo vale 0.

## 11. Decisiones abiertas
1. ¿Las **piezas del sistema** (los 48 tipos de objeto del código: sillas, árboles, vehículos…) son modelos del mercado, o son **básicos** que tiene todo el mundo? **(P)** Básicos: forman parte de la aplicación y no se imprimen; el mercado es para piezas, avatares, vestuario y escenas (como pediste).
2. ¿Un jugador puede tener dos ejemplares del mismo modelo? **(P)** No, salvo que se admita expresamente (regalo/traspaso recibido): entonces se permite y sirve para revender.
3. ¿«Uso físico» limitado en ediciones raras (un objeto único solo puede estar en una escena a la vez)? **(P)** No por ahora: complica mucho el contar usos.
4. ¿Un traspaso pide aceptación del receptor? **(P)** Sí, y caduca a los 7 días.
5. ¿Las posturas, secuencias y registros de construcción son modelos? **(P)** Después de las cuatro categorías pedidas, como una quinta («Movimiento»).
6. ¿Quién aprueba lo que publican los jugadores (M5)? Moderación y licencia: [economia.md](economia.md) y condiciones de uso.
