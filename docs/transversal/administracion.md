# Spec — Aplicación de administración (local)

> **Estado: AD0 a AD5 hechos (2026-12-12).** Código en `admin/` (`conexion.py` túnel SSH + base + órdenes por SSH, `servidor.py` API y protecciones, `__main__.py` arranque, `index.html` con cinco pestañas, `iniciar.bat`, `probar.py`) y la migración `backend/migraciones/004_auditoria.sql` (la aplica el servidor al publicar). Decisión de Héctor: **la administración es una aplicación local que nunca se sube al servidor.** Sustituye a los scripts sueltos de `deploy\` (`cuentas.ps1`, `correo.ps1`, `version.ps1`, `copia.ps1`) para lo que se hace a diario; los scripts se quedan para publicar, restaurar copias y lo que ya existe. Depende de [cuentas_y_datos.md](cuentas_y_datos.md).

**Criterio de aceptación:** el administrador arranca la aplicación en su PC, ve las cuentas y su estado, suspende, reactiva o borra una, confirma un correo a mano, ve los objetos de un jugador, comprueba el estado del servidor (versión, base, correo, copias) y consulta qué se hizo; todo sin escribir comandos, y sin que el servidor público tenga ninguna ruta ni rol de administración.

## 1. Cómo funciona

```
PC del administrador                                   VPS (oriontales.com)
┌────────────────────────┐   túnel SSH (tu clave)      ┌──────────────────────────┐
│ admin/ (FastAPI + una  │ ─────────────────────────▶  │ PostgreSQL (avatar3d-db) │
│ página en 127.0.0.1)   │   SSH: docker exec / pg_dump│ contenedor del correo    │
└────────────────────────┘ ─────────────────────────▶  └──────────────────────────┘
```

- **La base se alcanza con un túnel SSH** a la red interna de Docker; el contenedor sigue **sin publicar ningún puerto**. Al arrancar, la aplicación abre el túnel hasta la IP interna de `avatar3d-db` (la lee con `docker inspect` por SSH) y lee la contraseña de la base de `bd_clave` **por SSH, solo en memoria**: no se guarda ningún secreto en el PC.
- **Lo que necesita el servidor** (probar el correo, copia con `pg_dump`) se lanza por SSH con `docker exec`, como hacen hoy los scripts.
- **La versión** se lee de `https://oriontales.com/api/salud`, sin SSH.
- **La interfaz** es una página servida solo en `127.0.0.1` (puerto elegido al arrancar) con un código aleatorio en el enlace y comprobación de `Origin`, para que ninguna web abierta en el navegador pueda manejarla. Carpeta propia `admin/` en el repositorio, **fuera** de lo que copia `deploy\preparar.ps1` (que solo lleva los archivos que nombra); `comprobar_docs.py` o `preparar.ps1` avisarán si algo de `admin/` aparece en `deploy/`.
- **Quién puede usarla:** quien tenga la clave SSH del VPS. No hay cuentas de administrador, ni columna `rol`, ni rutas `/api/admin/*` en el servidor público: **una superficie de ataque menos**. El segundo factor y los roles ya no hacen falta; lo que protege es el acceso SSH.

## 2. Funciones por fases

| Fase | Qué trae | Sustituye a |
|---|---|---|
| **AD0** ✅ | Esqueleto: arranque con `admin\iniciar.bat`, túnel SSH, página con la lista y búsqueda de cuentas (nombre, correo, código, estado, confirmado, alta, objetos) y el estado del servidor (versión de la interfaz y del servidor) | `cuentas.ps1` (listar), `version.ps1` |
| **AD1** ✅ | Acciones sobre una cuenta: suspender y reactivar (`estado`), cerrar sus sesiones, confirmar el correo a mano, borrar (con sus objetos). Borrar va **en dos pasos**: primero suspender y después borrar escribiendo el nombre. Cada acción pide confirmación; se anotan en la auditoría (AD3) | `cuentas.ps1 -Cuenta`, `-Borrar` |
| **AD2** ✅ | Sistema: tamaño y conexiones de PostgreSQL, prueba del correo, última copia y botón de copia. Objetos: ver y borrar uno a uno los de un jugador (botón «Objetos (N)» de la cuenta) | `correo.ps1 -SoloProbar`, `copia.ps1` |
| **AD3** ✅ | Registro de auditoría **en la base** (tabla `auditoria`, migración propia, escrita en la misma transacción que el cambio; mientras el VPS no tenga la migración 004, las acciones se anotan en `admin/auditoria.log`, fuera del repositorio) y estadísticas (altas por día de 30 días, sin confirmar y reservas vencidas, con sesión, con objetos, objetos por tipo) | consultas a mano con `psql` |
| **AD4** ✅ | Pestaña **Publicar**: compara la versión de este PC (commit, rama, cambios sin commit) con la del servidor (commits sin publicar) y lanza `deploy\publicar.ps1` con su salida en pantalla (botón con confirmación, cancelar, casillas «cuenta de prueba» y «publicar con cambios sin commit»). Sin `forzar` rechaza publicar con el árbol sucio. Anota `publicar` y `publicar-fin` en la auditoría. La clave SSH, si no hay clave, se pide en la ventana de la aplicación (el script hereda la consola; varias veces) | `publicar.ps1` a mano |
| **AD5** ✅ | Pestaña **Creaciones**: lista los modelos de la base (catálogo y borradores de los jugadores, con autor, versión, ejemplares y tamaño; filtro por texto, tipo y estado) y **baja los marcados a `catalogo/`** de este PC como `.json` + ficha con el **mismo código** (`backend/catalogo.py`: `modelos_de` y `escribir_modelos`). Es la forma de tener en archivos lo que se crea en la nube (copia y paso al catálogo oficial: commit y `catalogo.py importar`). No cambia nada en el servidor; anota `bajar-modelos` en la auditoría. En local, sin túnel: `python -m backend.catalogo exportar <cuenta o código> [tipo] [carpeta]` con `AVATAR3D_BD` | descargar a mano |
| **Más adelante** | Con la economía, el mercado y los reportes: moderación, transacciones, devolver o quitar objetos | — |

## 3. Cómo se usa

- `admin\iniciar.bat` (o `python -m admin`): pide la contraseña SSH del VPS dos veces (con clave SSH, ninguna), abre el túnel e imprime un enlace `http://127.0.0.1:<puerto>/?t=<código>` que abre en el navegador. Cada arranque genera otro código y otro puerto.
- **Cuatro pestañas:** *Cuentas* (lista y acciones), *Sistema* (PostgreSQL, tablas, migraciones, «Probar el correo del servidor», «Hacer una copia ahora»), *Auditoría* y *Estadísticas*.
- **Lo que pasa por SSH** (probar el correo y la copia) se ejecuta cuando pulsas el botón; sin clave SSH, la contraseña se pide **en la ventana de la aplicación**, no en el navegador. Si no la escribes, la acción vence a los 90 s (correo) o 10 min (copia) y lo dice. La copia es `pg_dump` comprimido, igual que `deploy\copia.ps1`, en `copias\avatar3d_AAAAMMDD_HHMMSS.sql.gz` (carpeta fuera del repositorio: lleva los datos de los jugadores). «Probar el correo» envía un correo real de prueba al propio buzón remitente.
- **La auditoría en la base necesita publicar** una versión del servidor: la migración `004_auditoria.sql` la aplica el servidor al arrancar. Hasta entonces la pestaña lo avisa y las acciones se siguen anotando en un archivo local.
- Variables opcionales: `ADMIN_IP`, `ADMIN_USUARIO`, `ADMIN_PUERTO_SSH`, `ADMIN_CARPETA`, `ADMIN_DOMINIO`; `ADMIN_BD` usa una base directa (desarrollo y pruebas, sin SSH).
- Pruebas: `ADMIN_BD=postgresql://… python admin/probar.py` (necesita una PostgreSQL ya migrada por el servidor).
- **Verificado:** pruebas contra PostgreSQL local y recorrido con navegador (lista, búsqueda, suspender, reactivar). **No verificado:** el túnel SSH contra el VPS real (solo escrito).

## 4. Reglas

- La aplicación **nunca muestra** contraseñas, hashes, tokens ni sesiones. Sí ve los correos de los jugadores (es su función): se trata como dato privado (no se registra en archivos ni se envía a ningún servicio externo).
- Toda acción que cambia algo es explícita (botón con confirmación), nunca un efecto de abrir una página.
- Si el túnel o el SSH fallan, la aplicación lo dice y no intenta nada más; no guarda la clave SSH ni la del VPS.
- Lo que escribe en la base respeta el esquema que migra el servidor (`backend/migraciones/`); la aplicación **no crea ni cambia tablas** salvo `auditoria`, que llega por una migración del servidor.

## 5. Límites

- Solo funciona con el PC del administrador y su clave SSH; no hay acceso desde el móvil. Es el precio de no exponer nada.
- Si el VPS está caído, la aplicación tampoco puede hacer nada (los scripts tampoco).
- Para no escribir la clave SSH en cada acción conviene usar **clave SSH en vez de contraseña** (`ssh-keygen` y copiar la pública al VPS); después se puede desactivar la entrada por contraseña del VPS. Pendiente: documentarlo en [despliegue.md](despliegue.md).

## 6. Pendiente de decidir

- Nada abierto de momento: la interfaz quedó como página local (FastAPI + HTML).
