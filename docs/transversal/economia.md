# Spec — Economía: tokens de un solo sentido

> **Estado: propuesta (2026-12-06), sin código.** Recoge la decisión de economía: **con dinero real se compran tokens del juego, pero los tokens no se pueden cambiar por dinero real.** Es parte de la plataforma ([plataforma.md](plataforma.md), línea N del [roadmap](../ROADMAP.md)) y la fase N3 (mercado) y N4 (ampliación y recompensas).

**Criterio de aceptación:** un jugador compra tokens con dinero, los gasta en una creación de otro jugador o en ampliar su mundo, un creador recibe tokens por sus ventas, y ningún camino permite convertir tokens en dinero; el balance de tokens de cualquier cuenta se puede reconstruir desde un libro de operaciones.

## 1. Decisión

| | |
|---|---|
| **Dinero → tokens** | Sí, compra de tokens con dinero real (proveedor de pagos) |
| **Tokens → dinero** | **No**, nunca: ni retirada, ni venta de cuentas por el sistema, ni canje por premios en metálico |
| **Entre jugadores** | Los tokens circulan con compras y ventas dentro del juego (mercado) |

## 2. Por qué es un buen modelo

- Más simple y más seguro que una economía con salida a dinero: sin especulación, sin retiradas, menos riesgo de ser una plataforma de pagos regulada y sin incentivo a «vaciar» el juego.
- El negocio queda claro: el dinero entra y los tokens se quedan dentro.

## 3. Consecuencias de diseño

- **Sumideros obligatorios.** Los tokens solo entran (compras y recompensas), así que hay que darles destinos o se acumulan y valen cada vez menos: **comisión en cada venta**, **ampliar el espacio** (bloques de 20×20), **reparar** los daños de un asedio ([conflicto_entre_mundos.md](conflicto_entre_mundos.md)), **entradas** a asedios y eventos, **herramientas** (armas, defensas), cosméticos.
- **Incentivo del creador.** Como no puede cobrar dinero, gana tokens que usa para crecer, comprar o cuidar lo suyo; hay que dejarlo claro en la comunicación del producto.
- **Recompensas** (visitas, creaciones populares, retos, defensas): equilibradas con los sumideros; con límites por cuenta y decrecientes para evitar el cultivo con cuentas falsas.
- **Nada de pagar para ganar:** los tokens compran espacio, cosméticos y herramientas, pero el poder de ataque se gana jugando ([conflicto_entre_mundos.md](conflicto_entre_mundos.md) §5).

## 4. Propiedad de las creaciones (decisión abierta)

Un JSON se copia sin esfuerzo, así que la propiedad es un **registro del servidor**. Opciones:
| Modelo | Cómo funciona | Pros / contras |
|---|---|---|
| **Licencia** | Se compra el derecho a usar la creación; el servidor lo anota en la cuenta | Simple; el comprador no puede revenderla salvo que se permita |
| **Edición limitada** | El creador fija un número de copias con número de serie | Da escasez y valor; más complejo |
| **Receta** | Se compra la receta y cada comprador instancia sus copias, con límites | Muy flexible; la escasez es menor |

Se puede combinar (p. ej. licencia con regalía al creador en cada reventa). Hay que decidirlo antes de N3.

## 4 bis. Opción: dos monedas (decisión abierta)

**Tokens** (comprados) y **puntos** (solo ganables jugando, no comprables ni canjeables por tokens salvo por cosméticos), para que las recompensas no devalúen lo que se compró. Aporta equilibrio y protege el «nada de pagar para ganar», a costa de explicar dos monedas al jugador.

## 5. Dinero real: requisitos y riesgos

- **Pagos:** un proveedor de pagos y, en tiendas de aplicaciones, sus comisiones; impuestos (IVA) por país.
- **Consumo:** condiciones de compra claras, derecho de desistimiento y reembolsos; un reembolso o un pago anulado debe poder retirar los tokens.
- **Menores:** límites de compra y consentimiento según la edad ([plataforma.md](plataforma.md) §8).
- **Fraude:** comprar tokens con una tarjeta robada y traspasarlos antes de la anulación; se evita con un **periodo de espera** antes de poder traspasar tokens recién comprados y límites de transferencia.
- **Sin criptomonedas ni NFT:** los tokens son una cuenta en el servidor, no un activo en una cadena de bloques.

## 6. Libro de operaciones

Cada cambio de saldo es una **operación inmutable** (compra, venta, comisión, recompensa, ampliación, reparación, reembolso) con fecha, cuenta y motivo; el saldo se obtiene sumándolas. Permite auditar, deshacer fraudes y detectar duplicaciones. Va en una base relacional con transacciones ([plataforma.md](plataforma.md) §5).

## 7. Fases

| Fase | Contenido |
|---|---|
| **E0** | Libro de operaciones y tokens de prueba (sin dinero) |
| **E1** | Mercado entre jugadores con comisión y licencias |
| **E2** | Ampliación por bloques y recompensas |
| **E3** | Compra de tokens con dinero real (proveedor de pagos, reembolsos, menores) |

Se empieza con tokens **de prueba** y la compra real va **al final**, cuando ya hay jugadores.

## 8. Decisiones abiertas

- Modelo de propiedad (§4) y regalías del creador.
- Una o dos monedas (§4 bis).
- Tamaño de la comisión y del periodo de espera.
- Qué proveedor de pagos y en qué países se abre.
- Edad mínima.
