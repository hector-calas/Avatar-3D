# Spec — Inventario del jugador en el servidor

> **Estado: hecho (2026-12-10), primera versión.** Es la primera pieza de la nube (objetivo 3, fase N1 de [plataforma.md](plataforma.md)): el servidor guarda en disco lo que tiene cada jugador. Hoy solo contiene las **islas capturadas** (el arsenal de Objetos); el mismo sistema servirá para lo que se cree y para el mercado ([economia.md](economia.md)). Sin cuentas todavía: hay un solo jugador, `local`.

**Criterio de aceptación:** capturar una isla, cerrar el navegador (o abrir desde otro navegador o equipo contra el mismo servidor) y ver la isla en el arsenal, sin tocar nada. Probado con Playwright: captura → archivo del servidor → navegador nuevo sin nada guardado → la isla aparece.

## Dónde se guarda (desde 2026-12-12: PostgreSQL)
Los objetos están en la tabla **`objetos`** de la base de datos (`backend/migraciones/002_objetos.sql`): `uid` (clave), `tipo`, `creador`, `propietario` (código de la cuenta en minúsculas, o `local` en el modo administrador), `datos` (JSONB con los parámetros validados), `orden` y `creado`. El inventario de un jugador es `SELECT … WHERE propietario = <jugador> ORDER BY orden`. Antes eran `jugadores/<jugador>/inventario.json`; `backend/importar.py` pasa a la base lo que hubiera. Razones de la elección (carpetas o base de datos): [cuentas_y_datos.md](cuentas_y_datos.md) §4.

Los archivos quedan para lo grande (miniaturas, vídeos): `<DATOS>/blobs/`, `AVATAR3D_DATOS` (por defecto `backend/datos/`; en el VPS, `deploy/datos_jugadores/` montada como volumen). La base se configura con `AVATAR3D_BD`. La lista se sustituye entera dentro de una transacción con un cerrojo por jugador; **un `uid` que ya es de otro jugador no se puede reclamar** (se descarta).

## Identidad de cada objeto
| Campo | Quién lo pone | Cambia |
|---|---|---|
| `uid` | el cliente al capturar (`newUid()`, 16 hex) | nunca: acompaña al objeto toda su vida (también en la escena: `ref.uid` de la isla colocada) |
| `creator` | **el servidor**, al ver un `uid` nuevo: el jugador que lo captura o crea | nunca |
| `owner` | **el servidor**: al principio igual a `creator` | solo lo cambiará una transacción del servidor (mercado, N3) |

El cliente no puede falsificar `creator` ni `owner`: el servidor ignora lo que traiga y conserva lo que ya tenía guardado para ese `uid`. Si se pone una isla en la escena y luego se quita, vuelve al arsenal con el mismo `uid`, creador y propietario.

## API (`backend/servidor.py`, FastAPI)
- `GET /api/yo/inventario` → `{ items }`. **El jugador sale de la cookie de sesión** (A1, 2026-12-11), nunca de la ruta: nadie puede pedir el inventario de otro. Sin sesión: 401, salvo con `AVATAR3D_ADMIN=1`, que da la carpeta `local` del modo administrador. La ruta antigua `/api/jugadores/{jugador}/…` ya no existe.
- `PUT /api/yo/inventario` con `{ items }` → sustituye la lista y devuelve la lista **validada** (parámetros recortados a sus rangos, colores correctos, sin `uid` repetidos, hasta 500 objetos, 1 MB por petición).
- `GET /api/salud`.
En desarrollo, Vite reenvía `/api` al puerto 8000 (`vite.config.js`); en el VPS lo hace nginx al contenedor `avatar3d-api` (que no se publica). Arrancar en local: `iniciar.bat` ya lo lanza; a mano, `python -m uvicorn backend.servidor:app --port 8000`.

## Cliente (`state/useInventory.js`)
- Al abrir carga el inventario del servidor; cada cambio se envía solo a los 0,3 s. El panel Objetos → Arsenal muestra el estado («Inventario guardado en el servidor», «Guardando…», «Sin conexión con el servidor…»).
- **Sin servidor** (caído, o la aplicación abierta como archivo): se trabaja con la copia local del navegador (`avatar3d.inventory.cache`), el inventario queda marcado pendiente y se reintenta cada 8 s y al abrir.
- **Sin pisar nada:** si un navegador trabajó sin ver al servidor, al reconectar se **une** con lo que el servidor tiene. Lo que el servidor tiene y no está aquí se conserva, salvo que ya estuviera en la última sincronización (borrado a propósito). Probado: servidor con 1 isla + navegador nuevo sin conexión que añade 2 → el servidor queda con 3.
- El arsenal antiguo de `localStorage` (`avatar3d.arsenal`) se migra una vez, con `uid` nuevos.

## Límites y siguiente
- **No hay cuentas ni autenticación:** quien llegue a `/api` puede leer y cambiar el inventario `local`. Vale para pruebas privadas (el despliegue actual va por túnel SSH); **no abrir al público** sin cuentas.
- Un solo dispositivo a la vez: dos pestañas editando a la vez se pisan (gana la última; no hay control de versiones).
- Cargar un `.json` de arsenal crea objetos con `uid` nuevos: mientras el `.json` exista, se puede duplicar. Cuando haya mercado, la propiedad será solo la del servidor y los `.json` dejarán de ser una forma de crear objetos.
- Siguiente: cuentas y sesión (el jugador sale de la sesión, no de la ruta), transacciones que cambian `owner`, la cartera de tokens y el historial en `capturas/`.
