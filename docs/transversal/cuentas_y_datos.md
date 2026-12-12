# Spec — Cuentas con correo y Google, recuperar la clave, base de datos y dónde viven los objetos

> **Estado: propuesta con decisiones tomadas (2026-12-12); C0 en curso.** Amplía las cuentas de [pagina_de_inicio.md](pagina_de_inicio.md) (hoy: nombre + contraseña, SQLite, sin correo) y decide dónde se guardan los datos de los jugadores ([inventario.md](inventario.md), [modelo_de_datos_en_la_nube.md](modelo_de_datos_en_la_nube.md)). **Nada está implementado.** Las decisiones marcadas «a decidir» bloquean el código.

**Criterio de aceptación:** un jugador se registra con correo (verificado) o con su cuenta de Google, entra por cualquiera de los dos caminos, recupera la contraseña desde un enlace que le llega al correo, y todo lo suyo (objetos, mundos) está en una base de datos que aguanta miles de jugadores y permite transacciones entre ellos.

## 1. Cómo es (tras C0, 2026-12-12)
- `backend/servidor.py` (FastAPI) + `backend/bd.py` (pool `psycopg_pool`, migraciones numeradas con cerrojo) + `backend/migraciones/001_cuentas.sql` y `002_objetos.sql`. Tablas ya creadas: `cuentas`, `credenciales`, `identidades` (vacía hasta C3), `sesiones`, `tokens` (vacía hasta C1), `ritmo`, `objetos`. Todavía solo se entra con nombre y contraseña: el correo llega en C1.
- Los límites de intentos viven en la tabla `ritmo` (sobreviven a reiniciar). Las cuentas se identifican por `codigo` (`J-XXXXXXXX`); el dueño de un objeto es ese código en minúsculas.
- Compose: contenedor `avatar3d-db` (postgres:16-alpine, sin puertos publicados, volumen `bd_datos`, `healthcheck`); la clave la genera `subir.ps1` en el VPS (`bd_clave`). `deploy/copia.ps1` baja un `pg_dump`. En local, `iniciar.bat` levanta `avatar3d-bd-local` (puerto 55432).
- `backend/probar.py` (25 comprobaciones contra una base real: cuentas, límites, aislamiento del inventario, persistencia al reiniciar, administrador). **SQLite eliminado (decidido 2026-12-12):** las cuentas del almacén antiguo (`cuentas.db`) eran solo de prueba; no se importan ni existe `importar.py`. Para borrar el archivo viejo del VPS: `rm /opt/apps/avatar3d/datos_jugadores/cuentas.db`.
- Escenas, avatares, piezas y posturas siguen siendo `.json` en el PC del jugador (el «retablo»); los mundos en el servidor llegan con C4/A3.

## 1b. C1 hecho (2026-12-12): registro con correo
- **Registro:** nombre, correo y contraseña (mínimo 10 caracteres, sin las más comunes ni igual al nombre; al entrar se aceptan las antiguas de 8). Cuenta con `correo_verificado = false` y correo con enlace `/?verificar=<token>` (token de 32 bytes, solo se guarda su hash, caduca en 1 h, un solo uso).
- **Rutas** (`backend/servidor.py`): `registro` (409 `nombre` | `correo`, 422 `nombre` | `correo` | `clave`), `entrar` (el campo `nombre` admite nombre **o correo**, sin distinguir mayúsculas), `verificar` (sin sesión: el enlace vale en otro navegador; 30 intentos por IP cada 10 min), `reenviar` (3 por hora y cuenta), `correo` (solo para cuentas anteriores al correo; cambiarlo en una cuenta con correo exigirá la contraseña, C5), `yo` (ahora devuelve `correo` y `verificado`, no el id).
- **Correo** (`backend/correo.py`): con `SMTP_HOST` envía de verdad (`SMTP_PUERTO` 465 TLS o 587 STARTTLS, `SMTP_USUARIO`, `SMTP_CLAVE`, `CORREO_DE`); sin él, escribe el correo con su enlace en el registro del servidor (desarrollo). Se envía en segundo plano: un fallo del proveedor no rompe el registro. En el VPS, esos datos van en `smtp.env` (lo crea vacío `subir.ps1`; lo rellena `deploy/correo.ps1`, que pide la contraseña del buzón en oculto, recrea el servidor y comprueba la cuenta paso a paso con `correo.diagnosticar` (configuración, conexión con certificado, autenticación del buzón, envío de una prueba; sin SMTP no da nada por bueno); no está en el repositorio). Buzón elegido: `admin@oriontales.com` (`smtp.hostinger.com`, puerto 465; el DNS ya tiene MX, SPF y DKIM de Hostinger; falta DMARC, opcional) y `AVATAR3D_URL` (`https://<dominio>`, que pone `subir.ps1`) fija la dirección de los enlaces, porque la cabecera `Host` la puede falsear quien llama.
- **Cliente:** el formulario pide nombre, correo y contraseña (dos veces); la entrada acepta «nombre o correo»; `Root.jsx` gasta el token de `/?verificar=` una sola vez y avisa en la página de inicio o dentro de la aplicación; `ui/EmailBanner.jsx` pide confirmar el correo (con «Reenviar enlace») o añadirlo en las cuentas antiguas.
- **Probado:** `backend/probar.py` (cuentas, correo, verificación, caducidad, un solo uso, límites) y un recorrido con Playwright sobre el navegador real (registro, aviso, enlace, entrada por correo, enlace malo, cuenta antigua). **Pendiente:** el envío real por el buzón de Hostinger (hace falta rellenar `smtp.env`) y que el aviso salga traducido (la aplicación solo está en español; la página de inicio sí está traducida).

## 2. Cuentas: correo y Google

### 2.1 Modelo
Se separa **quién eres** (cuenta) de **cómo entras** (identidades):

| Tabla | Campos | Notas |
|---|---|---|
| `cuentas` | `id`, `codigo` (`J-…`), `nombre` (público, único), `correo` (único, minúsculas, privado), `correo_verificado`, `creada`, `estado` | el nombre es el que ven los demás; el correo nunca se muestra |
| `credenciales` | `cuenta`, `sal`, `clave` | opcional: una cuenta solo-Google puede no tener contraseña |
| `identidades` | `cuenta`, `proveedor` (`google`), `sub`, `correo` | `sub` es el identificador estable de Google (el correo puede cambiar) |
| `tokens` | `hash`, `cuenta`, `tipo` (`verificar`, `recuperar`), `expira`, `usado` | se guarda el SHA-256, nunca el token; de un solo uso |
| `sesiones` | como hoy | al cambiar la contraseña se borran todas |

### 2.2 Registro con correo
1. Formulario: nombre, correo, contraseña (+ casilla de aceptar condiciones y privacidad).
2. El servidor crea la cuenta con `correo_verificado = 0` y envía un enlace `https://oriontales.com/?verificar=<token>` (caduca en 1 h).
   **Liberación del correo (decidido 2026-12-12):** un correo sin confirmar queda reservado solo una hora (`cuentas.correo_desde`, migración 003). Pasada la hora, quien se registre con ese correo (o lo añada) lo recibe y la cuenta anterior se queda sin correo ni enlaces pendientes (puede añadir uno de nuevo desde el aviso de la aplicación). Pedir otro enlace **no** alarga la reserva (si no, se podría bloquear un correo ajeno pidiendo reenvíos). Un correo confirmado no se libera nunca. La liberación se hace al registrarse o añadir un correo, no con un proceso aparte. Probado en `backend/probar.py`.
3. Sin verificar se puede entrar pero **no** acuñar, publicar ni comerciar; tampoco se puede recuperar la contraseña. Evita correos con errores de escritura y cuentas basura.
4. Entrar: campo «nombre o correo» + contraseña. Los límites de ritmo y la respuesta idéntica para usuario inexistente se mantienen.

### 2.3 Google
- **Google Identity Services** (botón «Continuar con Google»): el navegador recibe un *ID token* y lo envía a `POST /api/cuentas/google`; el servidor lo verifica con la biblioteca `google-auth` (firma, `aud` = nuestro Client ID, `exp`, `email_verified`). **No hace falta secreto de cliente**, solo el *Client ID*.
- Si el `sub` ya existe → entra. Si no, y el correo (verificado por Google) coincide con una cuenta existente → **vincula** (solo con `email_verified = true`); si no coincide, crea cuenta nueva y pide elegir el nombre público.
- Qué hace falta de tu lado: crear un proyecto en Google Cloud Console, pantalla de consentimiento (externa) y una credencial «ID de cliente OAuth» tipo web con origen autorizado `https://oriontales.com`. Pasos en §6.

### 2.4 Recuperar la contraseña
- `POST /api/cuentas/olvide {correo}` responde **siempre lo mismo** («si existe, te hemos escrito») para no revelar qué correos están registrados; límite por IP y por correo.
- Si existe y está verificado: token aleatorio de 32 bytes, guardado como hash, **caduca en 1 h y se usa una vez**; enlace `…/?restablecer=<token>`.
- `POST /api/cuentas/restablecer {token, clave}`: cambia la contraseña, **cierra todas las sesiones**, marca el token usado y avisa por correo («tu contraseña se ha cambiado»).
- Una cuenta solo-Google puede así **añadir** contraseña; no hay camino que salte la verificación del correo.

### 2.5 Cuentas actuales (sin correo)
Las de prueba pueden borrarse (no hay jugadores reales). Si se conservara alguna: en el próximo acceso se pide añadir y verificar un correo; mientras tanto sigue entrando por nombre.

### 2.6 Envío de correo
Hace falta un servicio de envío; el VPS no debe mandar correo directo (puerto 25 bloqueado y mala reputación). Opciones, todas por SMTP/API desde el servidor, con remitente `no-reply@oriontales.com` y los registros **SPF, DKIM y DMARC** en el DNS de Hostinger:

| Opción | Coste | Notas |
|---|---|---|
| Resend | gratis hasta ~3 000/mes | API sencilla, verificación de dominio con 3 registros DNS |
| Brevo (Sendinblue) | gratis 300/día | SMTP y API, panel de entregas |
| Amazon SES | céntimos por mil | el más barato a escala; más trabajo de alta |
| Buzón de Hostinger | incluido en algunos planes | válido para empezar si el plan lo trae; límites bajos de envío |

El código solo habla con una función `enviar_correo(a, asunto, texto, html)`; cambiar de proveedor es cambiar variables de entorno (`SMTP_HOST`, `SMTP_USUARIO`, `SMTP_CLAVE`, `CORREO_DE`). Sin esas variables (desarrollo), los correos se **escriben en el registro** del servidor, para probar sin enviar nada.

### 2.7 Seguridad y normativa
- Contraseña: scrypt como hoy; mínimo 10 caracteres (hoy `MIN_CLAVE`) y rechazo de las más comunes.
- Los límites de ritmo pasan de memoria a la base de datos (sobreviven a reiniciar y valen con varios procesos).
- Cookie igual que hoy; añadir `Content-Security-Policy` ahora que hay inicio de sesión con un tercero.
- **RGPD:** el correo es dato personal. Hace falta aviso de privacidad y condiciones (texto mínimo), **borrar la cuenta** (y todo lo suyo) y **descargar mis datos**; **decisión 2026-12-12 (pendiente de cambiar el código):** se envían **por correo** al correo verificado, no se descargan en el navegador (ver [mercado.md](mercado.md) §1b, recinto cerrado). Sin esto no se debería abrir el registro al público.

## 3. Base de datos

### 3.1 SQLite o PostgreSQL
| | SQLite (hoy) | PostgreSQL |
|---|---|---|
| Jugadores | cómodo hasta miles con un solo servidor | decenas de miles y más |
| Escrituras a la vez | una cada vez (WAL ayuda; los reintentos se notan con mercado) | muchas en paralelo |
| Transacciones entre jugadores (mercado, tokens) | sí, pero bloquea toda la base | sí, con bloqueo por fila |
| Consultas sobre JSON | limitadas | `JSONB` con índices |
| Más de un proceso o servidor | frágil | su razón de ser |
| Copias de seguridad | copiar un archivo (con cuidado) | `pg_dump` / copias continuas |
| Coste operativo | cero | un contenedor más (~100–200 MB de RAM), actualizaciones, copias |

**Recomendación: PostgreSQL desde ya**, en un contenedor `avatar3d-db` en la red interna (sin publicar puerto), con un volumen y copia diaria con `pg_dump`. Razones: (1) tú pediste manejar muchos usuarios, (2) el mercado y los tokens son transacciones entre dos jugadores y el libro encadenado necesita escribir en serie sin bloquear lo demás, (3) hoy solo hay datos de prueba, así que migrar ahora no cuesta nada y hacerlo con jugadores reales sí. SQLite seguiría siendo válido si se prefiere un solo servidor sencillo; el coste de elegirlo es la migración después.

Para no atarse: todo el acceso a datos pasa por un módulo `backend/bd.py` (conexión, esquema y migraciones numeradas, `001_cuentas.sql`…) y el resto del servidor no escribe SQL suelto.

### 3.2 Migraciones
Archivos SQL numerados + tabla `migraciones`; el servidor aplica al arrancar las que faltan. Cada despliegue puede cambiar el esquema sin tocar los datos.

## 4. ¿Objetos en carpetas por usuario o en la base de datos?

**Respuesta: en la base de datos; los archivos solo para lo grande.**

| Criterio | Carpetas por usuario | Base de datos |
|---|---|---|
| Un objeto cambia de dueño (venta, regalo) | mover archivos entre carpetas: no es atómico; un fallo a medias duplica o pierde el objeto | una sola `UPDATE` dentro de una transacción junto con el pago en tokens |
| «¿Quién tiene el objeto `uid`?», «todo lo que está a la venta», «lo que ha creado X» | recorrer carpetas | consulta con índice |
| Libro de series y tokens | un archivo aparte que debe cuadrar con las carpetas | mismo almacén, misma transacción |
| Cuotas y límites (500 objetos, 100 por mundo) | contar archivos | `COUNT` |
| Dos pestañas o dos equipos | el último que escribe pisa (hoy) | versión de fila (control optimista): el segundo recibe un conflicto |
| Copias de seguridad coherentes | copiar carpetas mientras se escribe | `pg_dump` consistente |
| Moderación, borrado de cuenta RGPD | buscar rastros por todo el disco | `DELETE` en cascada |
| Inspeccionar a mano | muy fácil | con `psql` o un visor |
| Archivos grandes (miniaturas, capturas, vídeos) | adecuado | no conviene meterlos en filas |

La razón de fondo: un objeto **con dueño, serie y precio** es un registro con reglas, no un documento suelto. Las carpetas siguen bien para lo que no tiene reglas.

### 4.1 Reparto propuesto
- **En la base de datos:** cuentas, `objetos` (`uid`, tipo, `creador`, `propietario`, `datos` JSONB, serie, creado), `mundos` (propietario, nombre, `datos` JSONB, `version`, actualizado), piezas y avatares guardados, `operaciones` (registro de construcción de cada mundo), el futuro libro de tokens y series, y las sesiones y tokens de correo.
- **En archivos** (`<DATOS>/blobs/ab/cd/<huella>.<ext>`, con la huella del contenido como nombre; la base guarda la huella y el dueño): miniaturas de mundos y objetos, capturas, vídeos grabados, imágenes para compartir.
- **Contenido del JSON dentro de la base** = el mismo `.json` validado de hoy (`sanitize*`); el servidor sigue siendo el que valida, y el cliente ligero ([modelo_de_datos_en_la_nube.md](modelo_de_datos_en_la_nube.md)) solo recibe lo que necesita para dibujar.
- El retablo con archivos `.json` sigue como herramienta de desarrollo y de creadores internos; **importar** a la cuenta pasa por el servidor, que asigna `uid` nuevos y creador.

### 4.2 Esquema
**Creado (C0, `backend/migraciones/001_cuentas.sql` y `002_objetos.sql`):**
```
cuentas(id, codigo, nombre, correo, correo_verificado, creada, estado)     índices únicos: lower(nombre), lower(correo) si no es nulo
credenciales(cuenta, sal, clave)
identidades(cuenta, proveedor, sub, correo)            vacía hasta C3
sesiones(token_hash, cuenta, expira)
tokens(hash, cuenta, tipo, expira, usado)              vacía hasta C1
ritmo(clave, marca)                                    límites de intentos
objetos(uid, tipo, creador, propietario, datos jsonb, orden, creado)
migraciones(version, aplicada)
```
`creador` y `propietario` son texto (el código en minúsculas, o `local`), sin clave foránea a `cuentas`: así el modo administrador funciona sin cuenta. Se añadirá la clave foránea cuando exista el mercado.

**Pendiente (migración nueva en cada fase):** `objetos.serie` (libro de series, N3), `mundos(id, propietario, nombre, datos jsonb, version, actualizado)` y `blobs(huella, propietario, tipo, bytes, creado)` (C4). Cada cambio de esquema es un archivo `NNN_nombre.sql`; nunca se edita uno ya aplicado.

## 5. Plan (cada paso se prueba antes del siguiente)
| Fase | Contenido | Criterio |
|---|---|---|
| **C0** ✅ | `bd.py` + PostgreSQL en el compose + migraciones; límites de ritmo, cuentas, sesiones y objetos en la base (las cuentas de prueba del SQLite antiguo se descartaron: no hay importación) | Todo lo de hoy funciona igual sobre Postgres; recrear contenedores no pierde datos; copia diaria con `pg_dump` |
| **C1** ✅ | Registro con correo, verificación y `enviar_correo` (con modo «escribir en el registro») | Crear cuenta → llega el enlace → verificar → entrar con nombre o correo |
| **C2** ✅ | Recuperar contraseña (`olvide` / `restablecer`) y aviso de cambio | Olvidar → enlace → nueva clave → las sesiones viejas dejan de valer; un token no sirve dos veces |
| **C3** ✅ (falta el Client ID de Google) | Google (`/api/cuentas/google`, botón en la página de inicio, vinculación por correo verificado) | Entrar con Google crea o vincula la cuenta |
| **C4** ✅ | Objetos en la base (`objetos`, inventario sobre la tabla); `mundos` para A3; blobs | El arsenal y un mundo se leen y guardan por la base; el `owner` solo cambia por transacción |
| **C5** ✅ (textos legales en borrador) | Aviso de privacidad y condiciones, borrar cuenta, descargar mis datos, CSP, página de «gestionar cuenta» | Borrar la cuenta elimina todo lo suyo; el registro se puede abrir al público |

**Hecho el 2026-12-12 (C2–C5), con sus decisiones:**
- **Recuperar contraseña (C2, `backend/micuenta.py`):** `olvide` responde siempre `{ok:true}` y solo envía a cuentas activas con correo confirmado (límites 10/h por IP y 3/h por correo); `restablecer` gasta el token solo si la contraseña es válida, cierra **todas** las sesiones, borra los límites de entrada fallida y avisa por correo. Enlace `/?restablecer=<token>` (caduca en 1 h).
- **Google (C3):** `verificar_google` valida el ID token con `google-auth` (importación perezosa) y el `GOOGLE_CLIENT_ID` del servidor; `/api/salud` publica el Client ID (no es secreto) y la interfaz carga el script de Google solo si existe. Se vincula por `sub`, o por correo **verificado por Google** a una cuenta ya existente; si ese correo lo tenía reservado sin confirmar otra persona, pierde la reserva. Una cuenta nueva pide nombre y aceptar las condiciones (`{falta:'nombre'}`) antes de crearse y nace con el correo confirmado y sin contraseña (puede añadir una con «¿Olvidaste tu contraseña?»). Una cuenta suspendida da 403.
- **Mundos y archivos (C4, `backend/mundos.py`, migración 005):** `mundos` (JSONB, hasta 20 por cuenta y 4 MB, nombre único sin distinguir mayúsculas, `version` con bloqueo optimista: guardar con versión vieja → 409 `{conflicto, actual}`) y `blobs` (miniaturas PNG/JPEG/WebP ≤ 512 KB **en la base como BYTEA**, no en carpeta; huella SHA-256; 100 archivos y 20 MB por cuenta; el tipo se decide por los bytes). Escribir exige correo confirmado. La interfaz guarda y abre mundos en Entorno → «Guardar / cargar escena» → «Mis mundos» (`panels/MyWorlds.jsx`, `state/worlds.js`). Las miniaturas aún no se usan en la interfaz. La validación del mundo es superficial (`type: 'scene'` y `v` entero); el cliente ya valida al abrir con `parseScene`.
- **Cuenta y datos (C5, migración 006):** el registro exige `acepto: true` (se guarda `condiciones_version` y `condiciones_en`; `CONDICIONES = "2026-12-12"` en `micuenta.py`: subirla cuando cambien los textos); `cambiar-clave` y `cambiar-correo` piden la contraseña actual (el correo nuevo queda sin confirmar y se avisa al anterior); `exportar` descarga un `.json` sin contraseñas ni tokens; `borrar` pide la contraseña (o escribir el nombre si es cuenta de Google), borra objetos, mundos y archivos y deja `creador='borrado'` en lo que ya es de otros. Páginas `deploy/legal/condiciones.html` y `privacidad.html` (**borradores: edad mínima 14 y plazos son supuestos míos, a revisar antes de abrir al público**). CSP en `deploy/nginx.conf` (probada con nginx en Docker y el recorrido completo sin violaciones); `/api/yo/mundos` admite 5 MB.
- **Activar Google en el VPS:** crear el Client ID (§6) y ejecutar `powershell -File deploy\google.ps1 -ClientId <id>.apps.googleusercontent.com`; lo escribe en `google.env` (aparte de `smtp.env`, que `correo.ps1` reescribe entero) y recrea el servidor.
- Pruebas: `backend/probar_cuentas2.py` (C2–C5 sobre PostgreSQL real, Google simulado).
- **Mercado (M0, migración 007, `backend/mercado.py`):** modelos, ejemplares con número de serie, traspasos y `cuentas.papel`; ver [mercado.md](mercado.md). Pruebas: `backend/probar_mercado.py`.

C0 va primero porque todo lo demás se escribe contra la base nueva. C1–C3 pueden hacerse con el modo «correo al registro» sin esperar al proveedor de correo.

## 6. Lo que tienes que preparar tú (en paralelo al código)
1. **Proveedor de correo:** elegir uno (§2.6), verificar `oriontales.com` y añadir en Hostinger los registros DNS que indique (SPF, DKIM, DMARC). Me pasas el host, usuario y clave **por variables de entorno en el VPS**, nunca por el repositorio.
2. **Google:** Google Cloud Console → proyecto nuevo → «APIs y servicios» → pantalla de consentimiento (usuario externo; nombre de la aplicación, correo de soporte, dominio `oriontales.com`) → Credenciales → «ID de cliente de OAuth» tipo *Aplicación web*, origen autorizado `https://oriontales.com` (y `http://localhost:5173` para desarrollo). Me pasas solo el **Client ID** (no es secreto). Mientras la pantalla de consentimiento esté en «pruebas», solo entran los usuarios de prueba que añadas; para público hay que pasarla a «producción» (para solo nombre y correo no exige verificación larga de Google).
3. **Textos legales** (desde 2026-12-12 en español, inglés y francés, en `deploy/legal/<idioma>/`; las traducciones son borradores pendientes de revisión): un aviso de privacidad y unas condiciones mínimas (yo dejo la estructura; el contenido final conviene que lo revises tú).

## 7. Límites y riesgos
- Con correo, si el proveedor falla nadie puede verificar ni recuperar: hay que ver las entregas y tener un segundo camino (contacto de soporte).
- Vincular Google por correo solo es seguro si Google asegura `email_verified`; nunca se vincula sin eso.
- Postgres añade operación: copias, actualizaciones de versión y vigilar el disco. Las copias se prueban restaurando, no solo haciéndolas.
- El borrado de cuenta debe decidir qué pasa con lo comerciado (objetos ya vendidos a otros): se anonimiza el creador, no se borra lo que ya es de otro.

## 8. Decisiones
**Tomadas (2026-12-12):**
- **PostgreSQL desde C0** (contenedor `avatar3d-db`, red interna).
- **Correo por el buzón de Hostinger** (SMTP del plan, remitente del dominio). Límites de envío bajos y entrega peor que un servicio dedicado: si molesta, se cambia de proveedor solo con variables de entorno (§2.6). Hasta tener el buzón, los correos se escriben en el registro del servidor.
- **Administrar cuentas (2026-12-12):** `deploy\cuentas.ps1` lista las cuentas del VPS (nunca claves ni tokens); `-Cuenta <nombre o J-código>` borra una cuenta y, en cascada, su clave, sus sesiones, sus tokens y **sus objetos** (`objetos.propietario` es texto, no clave foránea, así que el script los borra aparte, en la misma orden); `-Borrar <prefijo_>` limpia las de prueba. Ambos piden escribir «SI». Borrar la cuenta de un jugador con su permiso (RGPD) será una función de la rueda de Ajustes (C5).
- **Correo confirmado para entrar (cambia la decisión anterior, 2026-12-12):** un jugador con cuenta no pasa de una pantalla intermedia «Confirma tu correo» (`home/ConfirmGate.jsx`, la muestra `Root.jsx` mientras `session.verified` sea falso) hasta pinchar el enlace. Motivo: con la reserva de 1 h, dejar jugar sin confirmar no tenía sentido y se podían ocupar correos ajenos. La pantalla reenvía el enlace, deja **corregir un correo mal escrito** (`/api/cuentas/correo` sustituye el correo mientras no esté confirmado e invalida el enlace anterior) y pide un correo a las cuentas que no lo tienen; consulta `/api/cuentas/yo` cada 5 s y al volver a la pestaña, así que continúa sola si el enlace se abre en otro navegador o en el móvil. El modo administrador no pasa por ella. Límite: es una barrera de la interfaz; el servidor sigue dando sesión a una cuenta sin confirmar (solo exigirá el correo confirmado para acuñar, comerciar y recuperar la clave).

- **El correo es obligatorio para registrarse** (decidido 2026-12-12): no hay cuentas sin correo, salvo el modo administrador. Las cuentas de prueba anteriores al correo siguen entrando por nombre y, al entrar, se les pide añadir uno.

**Abiertas:**
- ¿Segundo factor (TOTP) más adelante? Sin decidir; encaja después de C5.
