# Spec — Multijugador: sala compartida, un avatar por jugador

> **Estado: propuesta (2026-12-06), sin código.** Recoge el diseño hablado. Es la **línea M** del [roadmap](../ROADMAP.md) y depende de un servidor que todavía no existe (B0, [b0_puente_ws.md](b0_puente_ws.md)); por el orden acordado (retablo primero) va después de él. La primera versión es **deliberadamente más pequeña que el modo individual**.

> **Relación con la plataforma (2026-12-06):** las visitas (M0), el avatar propio (M1) y la construcción colaborativa (M2) son la base de [plataforma.md](plataforma.md) (visitar y husmear mundos ajenos, cooperar) y de [conflicto_entre_mundos.md](conflicto_entre_mundos.md) (defender juntos). Esta spec describe la v1 recortada; la plataforma añade cuentas, mundos persistentes, mercado y economía.

**Criterio de aceptación (v1):** dos personas en navegadores distintos entran a la misma sala; cada una controla un avatar (camina, corre, salta, gesticula) y ve el del otro moverse con fluidez sobre el mismo escenario, que construye solo el anfitrión.

## 1. Alcance de la v1

| Dentro | Fuera (por ahora) |
|---|---|
| Un avatar por jugador: crea o elige el suyo al entrar | Reparto de varios avatares por jugador, selección, secuencias del reparto |
| Una sala con un escenario compartido (piso, fondo, luz, objetos) | Guion, secuencias y reproductor compartidos |
| El anfitrión construye; los demás juegan | Construcción colaborativa, deshacer compartido |
| Movimiento: caminar, correr, saltar, girar; emociones y gestos | Combate con impactos detectados |
| Entrada por enlace a la sala | Cuentas, amigos, matchmaking |
| Cada jugador usa su cámara | Cámaras compartidas, grabación compartida |

## 2. Por qué encaja con lo que hay

- **El estado es JSON pequeño:** un avatar son sus parámetros (`state/avatarState.js`), la escena una lista de objetos.
- **Los cambios de objetos ya son operaciones:** el registro de construcción guarda `add`, `del` y `set` con parche (ver [objetos.md](../derecha/mundo/objetos.md)); es casi un protocolo de sincronización hecho.
- **El movimiento es procedimiento:** caminar, correr y saltar dependen de unas pocas entradas (`walking`, `gait`, `walkSpeed`, `jump`, posición y giro). **No hace falta enviar el esqueleto**: cada cliente anima localmente y solo se envían las entradas.
- **Un servidor sin GPU:** la GPU solo se usa en la fábrica de avatares (decisión de [arquitectura.md](arquitectura.md)).

## 3. Qué se sincroniza

| Dato | Frecuencia | Notas |
|---|---|---|
| Aspecto del avatar (el `.json`) | Una vez al entrar y al cambiar | Solo claves conocidas (`SAVED_KEYS`) |
| Entradas: `walking`, `gait`, `walkSpeed`, `jump`, giro | Al cambiar | Cada cliente anima con su propio motor (`gait.js`) |
| Posición y giro | ~10 veces por segundo | El cliente que mueve a su avatar informa (hoy `onWalkMove` lo hace cada 0,25 s); los demás **interpolan** |
| Emociones, gestos, posturas de una lista | Eventos puntuales | |
| Operaciones de objetos y ambiente | Del anfitrión a los demás | Las del registro de construcción; quien entra tarde recibe la escena completa |
| Entrada y salida de jugadores | Eventos | |

## 4. Servidor y roles

- **Servidor mínimo** (FastAPI y WebSocket, el de B0): salas, estado de la sala en memoria, repartidor de mensajes y validación de quién puede hacer qué. Sin base de datos en la v1.
- **Roles:** **anfitrión** (crea la sala, edita objetos y ambiente, y también juega con un avatar) y **jugador** (solo mueve su avatar). Se evita así de entrada que dos personas editen lo mismo.
- **Autoridad:** el servidor decide qué es válido y el orden de los cambios; ante dos cambios simultáneos gana el último en llegar. Un simple repetidor sería más rápido de hacer, pero cualquiera podría modificar lo de otro.
- **Acceso:** un enlace a la sala (una cuenta es más cara y se deja para después).

## 5. Cambios previstos en el cliente

1. **Modo «sala»** de la aplicación junto al modo individual: los paneles se reducen a lo propio (avatar, ropa, acciones, emociones) y Objetos solo para el anfitrión.
2. **Avatares remotos:** son avatares de solo lectura; reutilizan `Face` y `Body2`, pero su posición y sus acciones las pone la red en vez del teclado.
3. **Posición:** hoy la calcula el cliente (`Face.jsx`) y avisa cada 0,25 s; hay que subir esa frecuencia y suavizar en los remotos.
4. **«El mío» en lugar de «el seleccionado»:** en red cada cliente controla un solo avatar.
5. **Cliente de red** (`useAvatarSocket.js`, previsto en ARQUITECTURA): conectar, reconexión, enviar y recibir.

## 6. Fases

| Fase | Contenido | Criterio |
|---|---|---|
| **M0** | **Observador:** una persona edita y las demás ven en directo, sin avatar propio | Dos navegadores ven la misma construcción |
| **M1** | **Un avatar por jugador**, con interpolación de la posición | Dos jugadores se ven caminar y saltar con fluidez |
| **M2** | Construcción colaborativa con roles | Dos personas editan sin pisarse |
| **M3** | Interacción entre avatares (mirarse, pelea coreografiada) | Ver [combate.md](../derecha/produccion/combate.md) |

## 7. Límites y riesgos

- **Pelear en red** es lo más difícil: la detección del impacto y la reacción deben decidirse en un solo sitio, y con latencia aparecen golpes que «no contaron».
- **Sin física en el servidor:** el suelo y los objetos son cinemáticos en cada cliente; cada avatar se apoya en lo que ve localmente.
- **La posición la calcula el cliente:** sin validación en el servidor, un cliente podría teletransportarse (no importa en una prueba entre amigos; sí en un servicio abierto).
- **Despliegue:** la prueba actual va por HTTP. Con HTTPS, el WebSocket debe ser `wss://` y el proxy debe dejar pasar la actualización de protocolo (ver el roadmap, línea D).
- **Tráfico:** con 6 jugadores y ~10 mensajes por segundo cada uno es mínimo; lo caro (cámara, vídeo, grabado) sigue siendo del cliente.

## 8. Decisiones abiertas

- ¿Tiempo real para jugar juntos o solo escenas compartidas para rodar? Lo segundo es mucho más barato (M0–M2) y encaja con el *machinima*.
- ¿Entrada por enlace o con cuenta?
- ¿El anfitrión también juega? (Natural que sí.)
- ¿La sala se guarda al vaciarse o desaparece? Desaparecer es lo simple; guardar pide persistencia en el servidor.
