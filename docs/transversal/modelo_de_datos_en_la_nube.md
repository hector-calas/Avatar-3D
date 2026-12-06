# Spec — Modelo de datos en la nube: cliente ligero, formatos internos y series

> **Estado: propuesta (2026-12-06), sin código.** Anota las ideas sobre **cómo viven los datos de los jugadores** en la plataforma ([plataforma.md](plataforma.md)): los jugadores no tienen acceso a los `.json`, no editan en local, trabajan con lo que tienen en sus **memorias de trabajo del servidor**, cada tipo de dato tiene su propia extensión interna y cada creación lleva un **número de serie** en un libro propio (sin cadenas externas). Son ideas para ir madurando; **nada está decidido salvo lo marcado**. Se construye después del retablo (línea N del [roadmap](../ROADMAP.md)).

**Criterio de aceptación (visión):** un jugador abre la aplicación, ve y edita solo lo que el servidor le asigna, sin poder descargar ni cargar archivos; cada creación suya tiene un número de serie verificable en el libro; y nadie puede aparecer como dueño de algo que no acuñó o compró.

## 1. Ideas recogidas

| Idea | Qué significa |
|---|---|
| **Sin acceso al código** | En la nube los jugadores no ven ni tocan los `.json`; los datos viajan cifrados (TLS) y firmados |
| **Una extensión por tipo** | Objeto, pieza, avatar, ropa, mundo, secuencia… cada uno con su extensión y su contenedor interno propios (hoy todos son `.json` con `v: 2`, [archivo.md](archivo.md)) |
| **Serie tipo NFT, cadena propia** | Cada creación acuñada tiene un número de serie y un historial de dueños en un **libro encadenado** que lleva el servidor; no se usan cadenas externas ni cuestan comisiones |
| **Cliente ligero** | La edición local **no está disponible** para los jugadores: trabajan con lo que tienen en sus **memorias de trabajo** en el servidor |

## 2. Cliente ligero

- El navegador **muestra y envía órdenes**; el servidor valida, guarda y es la única fuente de verdad. No hay menú Archivo, «Cargar» ni biblioteca de ejemplos para el jugador: su **inventario** y sus **mundos** los sustituyen.
- Las operaciones de construcción ya existen como **registro de construcción** (`add`/`del`/`set`, [objetos.md](../derecha/mundo/objetos.md)): son lo que el cliente mandaría al servidor y sirven de historial y deshacer.
- La **vista previa es local** (mover un deslizador se ve al instante) y el cambio se confirma en el servidor al soltar; si lo rechaza (límite, saldo), se revierte.
- **El retablo actual** (con archivos `.json`) queda como **herramienta de desarrollo y de creadores internos**; el cliente de la nube sería un modo aparte (decisión abierta).
- Los **vídeos** se siguen grabando en el cliente: son una salida, no un dato editable ([produccion_de_video.md](../derecha/produccion/produccion_de_video.md)).

## 3. Memorias de trabajo y cuotas

Lo que «tiene» un jugador en el servidor, con topes que crecen comprando o ganando ([plataforma.md](plataforma.md) §2):
- **Inventario:** objetos, avatares y ropas que posee.
- **Mundos:** un número finito (base 40×40 y 100 objetos cada uno).
- **Borradores e historial de deshacer** (cuántos pasos guarda el servidor: abierto).

Todos los límites son **datos de la cuenta** que valida el servidor.

## 4. Formatos internos por tipo

- El servidor guarda cada tipo en su contenedor propio (con versión, firma y número de serie); el cliente recibe lo necesario para dibujar.
- Los `parse*`/`sanitize*` actuales siguen siendo el validador de contenido ([plataforma.md](plataforma.md) §3).
- El `.json` abierto actual pasa a ser el **formato de desarrollo**; la conversión al contenedor interno la hace el servidor.

## 5. Número de serie y libro encadenado

- Cada creación acuñada recibe un **certificado de serie**: identificador único, creador, número (p. ej. 12/100 en una edición limitada), fecha y huella del contenido.
- El **libro** es una lista de operaciones inmutables (acuñar, vender, regalar, licenciar, retirar) en la que cada una incluye la huella de la anterior: cualquier alteración se detecta. Es el mismo principio del libro de tokens ([economia.md](economia.md) §6) y puede ser el mismo almacén.
- Encaja con el **modelo de propiedad** pendiente ([economia.md](economia.md) §4): licencia, edición limitada o receta; la serie da sentido sobre todo a la edición limitada.
- **Sin criptomonedas ni cadenas externas:** es un registro del servidor, no un activo en una cadena pública. El número de serie prueba la propiedad **dentro de la plataforma**.

## 6. Límites (lo que el cifrado no resuelve)

- El cliente **debe recibir los datos para dibujarlos**; con las herramientas del navegador se puede ver el contenido. No se puede impedir copiar el **aspecto**; se protege la **propiedad** (nadie puede acuñar un certificado o aparecer como dueño en el libro), la **integridad** (firma), el **acceso** y el tráfico (TLS).
- **Siempre en línea:** sin servidor no hay edición ni juego; hace falta el backend ([arquitectura.md](arquitectura.md)) antes de cualquier versión para jugadores.
- **Coste:** almacenamiento y tráfico por jugador (los datos pesan pocos KB, a medir).
- **Legal:** si el jugador no puede sacar sus datos, hay que prever el **cierre de cuenta o de servicio**, y el acceso, la portabilidad y la supresión de datos personales (RGPD en Europa).

## 7. Decisiones abiertas

- ¿El retablo se mantiene como herramienta interna y el cliente de la nube es un modo aparte?
- Guardado automático o con botón «guardar» (y qué pasa con los borradores).
- Qué cuenta en la memoria de trabajo y cuánto de cada cosa al empezar; pasos de deshacer en el servidor.
- Qué pasa al perder la conexión (perder lo no guardado o conservarlo en el navegador hasta reconectar).
- Cómo se comparte un diseño sin archivos (solo mercado y enlaces).
- Modelo de propiedad y formato exacto del certificado de serie.

## 8. Fases previstas

Se integra en la línea N ([plataforma.md](plataforma.md) §6): el **libro y las series** llegan con el mercado (N3) y el **cliente ligero** con las cuentas y mundos en la nube (N1).
