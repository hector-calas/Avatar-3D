# Spec — Creaciones con código, blueprints, materiales y misiones

> **Estado: diseño (2026-12-10), nada implementado.** Sigue a [inventario.md](inventario.md) (cada objeto ya tiene `uid`, `creator`, `owner`) y se apoya en [economia.md](economia.md) (economía de un solo sentido: dinero → tokens, los tokens no se cambian por dinero) y en el registro de construcción (`src/buildLog.js`, spec en [objetos.md](../derecha/mundo/objetos.md)). Los números (precios, recompensas, topes) son **estimaciones a ajustar** al probar.

## 1. Código de toda creación
Hay que separar el **diseño** (el plano) de la **unidad** (un ejemplar).

| | Qué identifica | Ejemplo | Quién lo fija |
|---|---|---|---|
| **Código de diseño** | el plano: «este puente» | `PUE-8F3K2A` (prefijo de tipo + hash del contenido) | el servidor, al registrarlo |
| **`uid` de unidad** | un ejemplar concreto | el `uid` actual | el servidor (ya existe) |
| **Serie** | número dentro de una edición | `3/50` | el servidor |

- El código sale del **hash del contenido normalizado** (tras `sanitize`, sin `id`, posiciones absolutas ni `ref`). Dos diseños idénticos dan el mismo código: gana quien lo registra primero, así nadie vende como suyo lo que ya existe.
- `creator` va en el diseño y no cambia nunca; `owner` va en la unidad y solo cambia por una transacción del servidor.
- Vale para todo lo vendible: pieza, postura, secuencia, escena, isla capturada. Prefijos previstos: `PIE` pieza, `PUE`… (el prefijo es el tipo principal), `POS` postura, `SEC` secuencia, `ESC` escena, `ISL` isla.
- Límite conocido: cambiar un detalle mínimo da otro código. Para el mercado no importa; más adelante la ficha podrá mostrar «similar a…».

## 2. Objeto construido y blueprint
- **Blueprint = registro de construcción** (`buildLog`, `LOG_VERSION`) + **lista de materiales** calculada + su código de diseño. No es un objeto de la escena: es el plano.
- **Objeto construido = una pieza** (grupo guardable) con `blueprint: <código>` y su propio `uid`.
- **Tener el plano no es tener el objeto:** para construir, el servidor descuenta los materiales del inventario y entrega la pieza.
- **Verificación:** el servidor puede reproducir el registro (`applyOps`, que ya pasa todo por `sanitizeObjects`) y comprobar que produce la lista de materiales declarada.
- **Licencia del blueprint** (campo `uses`): `n` usos fijados por el creador, o `0` = ilimitado (se vende más caro). Cada construcción consume un uso.

### Formato (propuesta)
```json
{ "type": "blueprint", "v": 1, "code": "PUE-8F3K2A", "name": "Puente de piedra",
  "creator": "local", "uses": 5,
  "materials": { "wall": 6, "plank": 3 },
  "log": { "...": "registro de construcción tal como lo graba buildLog" } }
```

## 3. Materiales y costes
- Cada tipo del catálogo (los 44 de la casa) tiene un **precio base** en tokens (campo `cost` en `objectTypes/`); lo pequeño es barato y lo grande caro.
- El inventario del jugador gana una cuenta de **materiales**: `{ tipo: existencias }`. Colocar un objeto de la tienda gasta una existencia; quitarlo con deshacer la devuelve (probar no cuesta).
- **Valor mínimo** de una pieza = suma de sus materiales. El mercado puede pagar más por el diseño.
- Esto sustituye el «se puede construir infinito» actual: hoy el único tope es `MAX_OBJECTS`; con materiales, colocar cuesta.
- Desmontar una pieza recupera una parte de los materiales (**50 % de partida**, a decidir) para no frustrar ni permitir acaparar.

## 4. Misiones
Una misión es un dato (JSON, como las escenas) con `id`, texto, **condición**, **recompensa** y misiones que desbloquea.

```json
{ "id": "t03-colocar", "tramo": "tutorial", "titulo": "Coloca tu primer objeto",
  "texto": "Abre la pestaña Objetos y coloca un banco.",
  "cond": { "evento": "obj.add", "tipo": "bench", "min": 1 },
  "premio": { "materiales": { "bench": 2 }, "tokens": 5 },
  "abre": ["t04-agrupar"] }
```

**Tres tramos:**
1. **Tutorial:** una misión por pestaña (avatar, rostro, caminar, objeto, guion corto). Premio: materiales y los primeros tokens, para que el jugador pruebe la tienda.
2. **Construcción:** «levanta una casa con 12 objetos». Premio: el **blueprint** de una pieza más compleja; sus materiales se compran en la tienda. La misión lleva a comprar.
3. **Historias:** «graba 20 s con dos avatares». Premio: objetos exclusivos o energía.

**Cómo se comprueban:** las condiciones son patrones sobre **eventos que la aplicación ya genera** (operaciones del registro de construcción, eventos del guion). Las que dan tokens las verifica el servidor repitiendo el registro; las del tutorial, que solo dan materiales de prueba, pueden fiarse del cliente.

**Anti-inflación:** los tokens se compran con dinero, así que cada token regalado es coste de la casa. Los tokens de misión solo en el **tutorial y una vez por cuenta**, con tope total; lo repetible da materiales o cosméticos, no tokens. Los tokens siguen sin poder cambiarse por dinero, lo que quita el incentivo de las granjas de cuentas.

## 5. Plan de construcción (en orden, cada paso se prueba)
| Fase | Qué | Prueba |
|---|---|---|
| C0 | Código de diseño (hash) y `blueprint` generado desde el registro actual; guardar/cargar `.json`; lista de materiales | node: mismo diseño → mismo código; reproducir el registro da los mismos materiales |
| C1 | Servidor: registrar diseños (`creaciones/`), código y serie los fija el servidor, verificar el registro | TestClient: no se puede falsificar `creator`; diseño repetido → mismo código |
| C2 | Materiales en el inventario y coste por tipo; construir desde un blueprint descuenta materiales | Playwright: sin materiales no se construye; deshacer los devuelve |
| C3 | Misiones: datos, panel, comprobación con eventos; tutorial completo | Playwright: recorrido del tutorial |
| C4 | Premios (tokens, materiales, blueprints) con el libro de operaciones | TestClient: premio una sola vez por cuenta |
| C5 | Mercado y tratos directos ([economia.md](economia.md)) | dos cuentas de prueba |

## 6. Decisiones abiertas
1. **Blueprint:** ¿n usos, ilimitado o ambos? (propuesta: ambos, el ilimitado más caro).
2. **Desmontar:** ¿se recupera el 50 % de los materiales?
3. **Misiones:** ¿tokens solo en el tutorial, y el resto materiales y planos? (recomendado).
4. **Edición limitada y regalía de reventa** para el creador (ver economia.md).
