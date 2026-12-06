# Spec — Plataforma en la nube: mundos propios, mercado, visitas y expansión

> **Estado: propuesta (2026-12-06), sin código.** Recoge la visión de producto hablada: la aplicación en la nube se comporta como **una especie de juego** en el que cada jugador crea mundos y vídeos, crea y vende objetos, avatares y ropas, visita los mundos de otros y puede cooperar con ellos o atacarlos. Es la **línea N** del [roadmap](../ROADMAP.md) y se construye **después del retablo** (orden acordado el 2026-12-05). Se apoya en el servidor de [arquitectura.md](arquitectura.md) y en las ideas de [multijugador.md](multijugador.md); la economía está en [economia.md](economia.md), el conflicto en [conflicto_entre_mundos.md](conflicto_entre_mundos.md) y los datos (cliente ligero, series) en [modelo_de_datos_en_la_nube.md](modelo_de_datos_en_la_nube.md).

**Criterio de aceptación (visión completa):** un jugador crea una cuenta, construye su mundo, crea un objeto o un avatar y lo vende a otro por tokens; otro jugador visita su mundo, gana una recompensa y graba un vídeo; el primero amplía su mundo con bloques de 20×20; y, si lo desea, expone una parte a un asedio.

## 1. Visión

| Idea | Qué significa |
|---|---|
| **Es un juego, pero para hacer vídeos** | El retablo (teatro/plató manual, [produccion_de_video.md](../derecha/produccion/produccion_de_video.md)) sigue siendo el núcleo: lo que se crea sirve para rodar escenas. El juego añade mundos, mercado y recompensas alrededor |
| **Cada jugador tiene mundos propios** | Un número **finito** de mundos y de objetos propios (los límites crecen comprando o ganando recompensas) |
| **Crear y vender** | Objetos, avatares y ropas son creaciones **comerciables** (§3) |
| **Visitar y husmear** | Los mundos de otros se pueden visitar y explorar según su privacidad (§4) |
| **Cooperar o atacar** | Construir y defender juntos, o asediar mundos ajenos con reglas (ver [conflicto_entre_mundos.md](conflicto_entre_mundos.md)) |
| **Crecer** | El espacio base se amplía en bloques de 20×20 ganados o comprados (§2) |
| **Economía de un solo sentido** | Con dinero real se compran tokens; los tokens **no** se cambian por dinero ([economia.md](economia.md)) |

## 2. Espacios y límites

- **Espacio base:** hasta **40×40** unidades y **100 objetos** (coincide con el tope actual de objetos por escena y con las escenas generadas, que respetan ≤ 100).
- **Ampliación:** en **múltiplos de 20×20** que se **suman** al espacio base, ganados como recompensa o comprados con tokens.
- **Modelo propuesto:** un mundo es una **cuadrícula de bloques** de 20×20 (el base son cuatro). Cada bloque lleva su suelo y un **cupo de objetos** que mantiene la densidad (p. ej. +25 por bloque; valor a decidir). La unión de bloques admite formas no rectangulares.
- **Lo que hay que resolver:** hoy el piso es **un solo disco o cuadrado** con tamaño, la sombra es un único mapa (4096) y solo se dibujan ocho luces puntuales; con mundos grandes habría que partir el suelo y la sombra por bloques y cuidar el rendimiento ([despliegue.md](despliegue.md): rendimiento en equipos modestos).
- Los límites (mundos, objetos, bloques) son **datos de la cuenta** que valida el servidor, nunca solo el cliente.

## 3. Creaciones comerciables

Lo que se crea es **dato paramétrico pequeño**: un objeto, una pieza, un avatar o una ropa es un JSON de pocos KB ([archivo.md](archivo.md)), no una malla. Eso hace barato guardarlo, validarlo en el servidor y comerciar con él, y evita subir modelos arbitrarios (derechos de autor, tamaño, seguridad).

- **Tipos comerciables:** objetos y piezas, avatares, ropas (conjuntos o prendas con sus ajustes de sastrería); más adelante mundos enteros, músicas y voces ([produccion_de_video.md](../derecha/produccion/produccion_de_video.md)).
- **El problema de la copia:** un JSON se copia sin esfuerzo, así que ser dueño **no puede basarse en el archivo**. La propiedad es un **registro del servidor**; opciones (decisión abierta, [economia.md](economia.md) §4): **licencia** anotada en la cuenta, **edición limitada con número de serie**, o **receta** que cada comprador instancia.
- **Creador:** cada creación guarda quién la creó (autoría), y puede cobrar una parte de las reventas (regalía).
- **Validación:** el servidor ejecuta los mismos `parse*` y `sanitize*` que el cliente para aceptar una creación (cantidad de objetos, rangos, colores), y aplica límites de tamaño y de frecuencia.
- **Biblioteca de la nube** ([despliegue.md](despliegue.md)) es la semilla del mercado: hoy solo lectura de ejemplos; pasaría a ser el catálogo.

## 4. Visitas, privacidad y recompensas

- **Visitar** un mundo es el **modo observador** de [multijugador.md](multijugador.md) (M0) ampliado con avatar propio (M1).
- **Privacidad por mundo:** privado, solo invitados, o público; y por zona (los bloques arriesgados de [conflicto_entre_mundos.md](conflicto_entre_mundos.md) son visibles a quien los ataca).
- **Husmear:** explorar sin interactuar con lo ajeno; no se puede copiar ni extraer el contenido (los objetos del mundo son del servidor).
- **Recompensas** por: visitar mundos nuevos, crear mundos o creaciones populares, completar retos, cooperar o defender. Hay que evitar el cultivo con cuentas falsas (límites por cuenta, recompensas decrecientes, verificación) y equilibrarlas con los sumideros de tokens ([economia.md](economia.md)).
- **Compartir:** enlace al mundo y al vídeo; los vídeos se graban en el cliente ([produccion_de_video.md](../derecha/produccion/produccion_de_video.md)) para no cargar el servidor.

## 5. Servidor y datos

Sobre el servidor de [arquitectura.md](arquitectura.md) (FastAPI y WebSocket; la GPU solo en la fábrica de avatares):
- **Cuentas y sesión; mundos persistentes** (el estado de un mundo es la lista de objetos y su historial de operaciones: el **registro de construcción** da un historial auditable y permite restaurar).
- **Libro de cuentas de tokens** y **mercado** con garantías transaccionales (una base de datos relacional; ya se usa Postgres en otros proyectos del equipo).
- **Almacén de creaciones** (JSON versionado), **moderación**, **límites y registro de actividad**.
- Los clientes siguen mostrando y animando; **el servidor decide** lo que importa (propiedad, límites, daños, recompensas).

## 6. Fases (línea N)

| Fase | Contenido | Criterio |
|---|---|---|
| **N0** | Retablo completo y servidor base (B0) | Hoy en curso / pospuesto |
| **N1** | **Cuentas y mundos propios** en la nube: guardar, cargar, enlaces | Un jugador abre su mundo desde otro equipo |
| **N2** | **Visitas** (observador) y vídeos compartidos | Otro jugador visita y ve en directo |
| **N3** | **Mercado** con tokens: comprar, vender y licencias | Se compra un objeto y se usa en un mundo |
| **N4** | **Ampliación por bloques** y recompensas | El mundo crece 20×20 |
| **N5** | **Cooperar y defender; atacar** con reglas | Ver [conflicto_entre_mundos.md](conflicto_entre_mundos.md) |

Cada fase es útil por sí sola; **la economía va al final**, cuando ya hay jugadores y contenido.

## 7. Riesgos

- **Alcance:** pasa de herramienta a **plataforma con economía**: servidor, cuentas, pagos, moderación y soporte; es un proyecto de otra escala que el retablo.
- **Legal:** pagos, consumo, impuestos, menores y reembolsos ([economia.md](economia.md) §5); datos personales.
- **Moderación y seguridad:** nombres, avatares (existe el conjunto «Desnudo»), música subida, denuncias, duplicación de objetos, cuentas falsas.
- **Coste:** mantener mundos, almacenamiento y tráfico; el vídeo en el cliente evita el coste más alto.
- **Rendimiento** con mundos grandes (§2).

## 8. Decisiones abiertas

- Cuántos mundos y objetos propios de base (el espacio base es 40×40 y 100 objetos).
- Modelo de propiedad: licencia, edición limitada o receta ([economia.md](economia.md) §4).
- Cupo de objetos por bloque y forma de unir bloques.
- Edad mínima y política de contenido (la violencia es de dibujos animados).
- Qué se vende además de objetos, avatares y ropas (mundos, músicas, voces).
