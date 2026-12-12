# Spec — Despliegue y biblioteca de la nube

> **Estado: D0 hecho (2026-12-06); D1 y la biblioteca con escritura, propuestas.** Describe cómo se publica la aplicación en un VPS para pruebas externas y cómo ofrece sus archivos de ejemplo. La línea D del [roadmap](../ROADMAP.md). La prueba actual es **sin dominio, sin HTTPS y sin producción**.

**Criterio de aceptación (D0, cumplido):** un solo comando sube la aplicación y sus archivos de datos a un VPS con Docker, se abre por IP y puerto, y desde la propia aplicación se pueden abrir los avatares, escenas, piezas, posturas, secuencias, ropa y registros de ejemplo con un clic.

## 1. Qué hay (D0)

- **La aplicación es un sitio estático:** `SINGLE=1 vite build` da un único `index.html` (1,3 MB). No necesita servidor propio, base de datos ni GPU, y no hace ninguna petición de red salvo la biblioteca.
- **`deploy/`** (en el repositorio): `docker-compose.yml` (nginx con `./web` en solo lectura), `nginx.conf`, `preparar.ps1`, `subir.ps1` y `LEEME.txt`.
  - `preparar.ps1` compila y deja en `deploy/web/` el `index.html` y `datos/` (con `Avatars`, `Escena`, `Piezas`, `Postura y posicion`, `Registros`, `ropa` y `datos/indice.json`). **No** copia vídeos, documentación, código ni herramientas.
  - `subir.ps1` pregunta IP, usuario, puerto y si queda público; sube `web/`, `docker-compose.yml` y `nginx.conf` en **una sola conexión SSH** (tar por la tubería, una petición de clave) y arranca el contenedor con `docker compose up -d --force-recreate`. Usa `sudo` si no es root y abre el puerto con `ufw` si es público.
  - **Privado por defecto:** el puerto queda enlazado a `127.0.0.1` y se ve por túnel SSH (`ssh -L`); para pruebas externas se pide público (`ENLACE=0.0.0.0` y `ufw allow`).
- **Qué NO viaja:** `docs/` (incluida `docs/SSH/`, que además está en `.gitignore`), `Videos/`, `src/`, `tools/`. Los datos del servidor (IP, puertos, accesos) no se guardan en el repositorio.
- **Verificado** en un Docker local con nginx (el índice de `/datos/`, rutas con espacios, 404 en rutas inexistentes) y subido a un VPS.

## 2. Biblioteca de la nube *(retirada 2026-12-12: sustituida por el mercado, ver [mercado.md](mercado.md); el texto de abajo es histórico)*

- **Qué es:** un botón **«☁ Biblioteca (N)»** junto a cada «↑ Cargar» (avatar, postura, secuencia, escena, ropa, pieza y registro de construcción) que lista los ejemplos de ese tipo, agrupados por carpeta, con buscador cuando hay más de 8.
- **Cómo funciona:** `deploy/preparar.ps1` genera `datos/indice.json` = `[{ p: ruta, n: nombre, t: tipo }]` (tipo = `avatar`, `scene`, `piece`, `posture`, `sequence`, `outfit`, `build-log`). La aplicación (`state/library.js`, `ui/Library.jsx`) lo lee, y al elegir un archivo lo baja y se lo entrega al lector de siempre **como si se hubiera elegido en el disco** (un evento falso con un `File`), de modo que no cambia ningún formato ni validación.
- **Sin índice no aparece:** con la aplicación abierta como archivo local o en desarrollo, todo sigue funcionando con los botones de «Cargar».
- **Límites:** solo lectura (guardar sigue siendo descargar un `.json`); sin subida de archivos propios; sin carpetas de usuario; no está en «Añadir posturas de archivo» de la pestaña Secuencias; las escenas con 100 objetos tardan en bajar si la conexión es lenta.

## 2b. Base de datos y copias (desde 2026-12-12)
- El compose lleva un contenedor `avatar3d-db` (PostgreSQL 16) además de `avatar3d-api` y `avatar3d-web`. No publica ningún puerto; los datos están en el volumen con nombre `bd_datos`, que sobrevive a recrear los contenedores y que `subir.ps1` no toca.
- La clave de la base la genera `subir.ps1` la primera vez en el VPS (`bd_clave`, solo legible por su usuario) y la pasa a compose como `BD_CLAVE`; el servidor espera a que la base responda y aplica solo las migraciones que falten.
- **Copia de seguridad:** `deploy/copia.ps1` baja un `pg_dump` comprimido a `copias\` (carpeta fuera del repositorio). Hacerla antes de cada actualización. Pendiente: copia diaria automática en el VPS y comprobar una restauración completa. Restaurar: `gunzip -c copia.sql.gz | docker exec -i avatar3d-db psql -U avatar3d -d avatar3d`.
- Las cuentas anteriores a PostgreSQL (SQLite, solo de prueba) se descartaron: no se importan; el archivo viejo `datos_jugadores/cuentas.db` se puede borrar. Detalle del modelo en [cuentas_y_datos.md](cuentas_y_datos.md).

## 3. Propuesto

### D1 · Producción
- **Dominio y HTTPS** con un proxy inverso (Caddy o nginx) y certificado; hoy va por `http://IP:puerto`.
- **Usuario sin privilegios y claves SSH** en vez de root con contraseña (el manual del servidor lo da por hecho).
- **Copias de seguridad** y un registro de **qué versión** está desplegada (fecha y commit).
- **WebSocket:** cuando exista el multijugador ([multijugador.md](multijugador.md)), el proxy debe dejar pasar la actualización de protocolo y el cliente usar `wss://`.

### Biblioteca con escritura (semilla del mercado)
En la visión de [plataforma.md](plataforma.md) la biblioteca pasa a ser el **catálogo del mercado** de creaciones (objetos, avatares, ropas) con propiedad, licencias y tokens ([economia.md](economia.md)).
- **Cuentas o salas** para guardar lo propio en el servidor, subir archivos y tener carpetas por usuario; depende del backend (B0).
- **Límites de espacio** por usuario y validación en el servidor (los mismos `parse*` que usa el cliente).
- **Audio y música** de las producciones ([produccion_de_video.md](../derecha/produccion/produccion_de_video.md)): dónde viven y cómo entran en el despliegue.

### Rendimiento
- Medir en equipos modestos (hoy solo con renderizado por software): sombras, hasta 8 luces de objeto, 6 avatares, 100 objetos.

## 4. Decisiones

- **nginx en Docker** y no un servidor de aplicaciones: la aplicación es estática.
- **Un solo `index.html` autocontenido:** simple de subir y sin rutas que fallen.
- **La biblioteca usa los lectores existentes** (evento falso) en lugar de un cargador nuevo: cero cambios en los formatos.
- **Los datos del servidor no entran en el repositorio:** `docs/SSH/` está en `.gitignore`.
- **Prueba antes de producción:** se despliega privado por túnel SSH y solo después se abre al público.

## 5. Riesgos

- Sin HTTPS y como root con contraseña: aceptable para una prueba, no para producción.
- La red del equipo de desarrollo puede impedir descargar imágenes de Docker (ocurrió con `nginx:alpine`; se resolvió con el espejo `mirror.gcr.io`).
- `datos/` es público: todo lo que esté en esas carpetas lo puede descargar cualquiera con el enlace.
