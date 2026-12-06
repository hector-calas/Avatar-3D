# Spec — Conflicto entre mundos: atacar, destruir, defender y cooperar

> **Estado: propuesta (2026-12-06), sin código.** Recoge el diseño de la parte de conflicto de la plataforma ([plataforma.md](plataforma.md), fase N5 de la línea N del [roadmap](../ROADMAP.md)): los jugadores pueden atacar y destruir parcelas de otros, o cooperar para construirlas y defenderlas. Parte de la idea de que **«un mundo perfecto y en paz no apasiona a nadie»**, pero **destruir lo que alguien tardó semanas en crear hace que se marche**. Principio rector: **el conflicto debe tener algo en juego, pero no borra lo que se creó.** Las mecánicas del avatar para pelear están en [combate.md](../derecha/produccion/combate.md); la economía, en [economia.md](economia.md).

**Criterio de aceptación (primera versión):** un jugador ataca la parte expuesta del mundo de otro entrando en una copia de ese mundo; las defensas actúan; el servidor resuelve el resultado; el atacante recibe un botín limitado, el defensor ve ruinas reparables y su mundo base intacto, y ambos reciben una repetición en vídeo.

## 1. Mecánica

- **Hogar seguro y frontera arriesgada.** El espacio base (40×40, [plataforma.md](plataforma.md) §2) es el **hogar** y **no se puede atacar**. Lo que se expone son los **bloques de ampliación** de 20×20 y una **cámara de tokens** que el jugador decide poner en juego a cambio de más recompensas. Arriesgas lo que eliges arriesgar.
- **Destruir = dañar, no borrar.** Los objetos de la zona expuesta tienen **vida**; al llegar a cero pasan a **ruinas** (visibles, reparables con tokens y tiempo). Solo se pierde para siempre algo elegido de antemano (decisión abierta, §6).
- **Botín limitado:** el atacante se lleva una parte de la cámara de tokens, **nunca objetos**: así no hay duplicación ni robos de lo que alguien vende.
- **Escudos y límites:** tras un ataque el defensor queda protegido un tiempo; máximo de ataques al día; los principiantes, protegidos; emparejamiento por tamaño y nivel.
- **Herramientas como objetos:** las armas de asedio (catapulta, ariete, torre de asalto) y las defensas (muros, torres, vallas, antorchas, brasero; algunos ya existen en el catálogo de [objetos.md](../derecha/mundo/objetos.md)) se crean con **las mismas recetas paramétricas**: se compite construyendo.
- **Cooperar:** alianzas con mundos compartidos y roles (construir, defender, reparar), usando la construcción colaborativa de [multijugador.md](multijugador.md) (M2) para las parcelas comunes.
- **Restaurar:** el **registro de construcción** ([objetos.md](../derecha/mundo/objetos.md)) permite volver a un estado anterior si algo falla o se hace trampa.

## 2. Cómo se resuelve un ataque

| Opción | Cómo es | Pros / contras |
|---|---|---|
| **A. Asedio asíncrono** (recomendada para empezar) | El atacante entra en una **copia (instantánea)** del mundo del defensor; las defensas actúan solas; el servidor resuelve el resultado y guarda una **repetición** | El defensor no tiene que estar conectado, no hay latencia ni se corrompe el mundo real, y cada batalla genera un **vídeo compartible** (encaja con el objetivo de hacer vídeos). Lo difícil: defender con IA y que el resultado sea justo y legible |
| **B. Tiempo real** | Los dos jugadores en el mismo mundo a la vez | Más emocionante, pero exige combate con impacto en el servidor, latencia y que ambos estén conectados |
| **C. Mixta** | A de base y B como evento (asedios programados) | Lo que se haría después |

Con A, los **defensores** (avatares de guardia o torres) necesitan comportamiento automático: reglas simples primero y control por IA después (enlaza con la línea B del roadmap, que se pospuso).

## 3. Lado social

- **Riesgo y recompensa:** quien expone más gana más; quien juega en paz recibe recompensas por visitas, concursos y creaciones: **no se obliga a nadie a pelear.**
- **Rivalidades, clanes, temporadas, asedios por eventos y clasificaciones**, y **repeticiones** de las mejores batallas como contenido para compartir.
- **Protección contra acoso:** bloquear, denunciar, no poder atacar siempre al mismo jugador y escudos para novatos.
- **Violencia de dibujos animados** (sin sangre); conviene decidir la edad mínima ([plataforma.md](plataforma.md) §8).

## 4. Lo que cambia en el diseño actual

- **Objetos con vida y estado** (sano, dañado, en ruinas): hoy son estáticos y sin atributos de resistencia; hace falta un campo de vida, etiquetas de «atacable» y una representación visual de las ruinas (inclinar, ennegrecer, quitar piezas).
- **El servidor valida cada acción** y decide los daños y el botín; los clientes solo muestran.
- **Combate con impacto decidido por el servidor** ([combate.md](../derecha/produccion/combate.md): la recomendación de empezar coreografiado cambia a «el impacto lo decide el servidor» en esta plataforma; el modo coreografiado sigue siendo válido para rodar vídeos).
- **Resolución reproducible:** la batalla se calcula con un reloj fijo y las mismas entradas, para repetirla y grabarla igual que el spot ([guion.md](../derecha/produccion/guion.md)).
- **Instantáneas** de mundos (copia de solo lectura para el asedio).
- Sin colisión entre avatares ni con objetos todavía ([coordenadas.md](coordenadas.md) §8): habría que añadirla para el asedio.

## 5. Equidad: nada de pagar para ganar

Los tokens compran **espacio, cosméticos y herramientas**, pero el **poder de ataque** (nivel de las herramientas, tamaño de los ejércitos) se gana jugando, con topes. Una moneda de «puntos» solo ganable ayuda a ello ([economia.md](economia.md) §4 bis).

## 6. Fases

| Fase | Contenido | Criterio |
|---|---|---|
| **C0** | Objetos con vida y estado, ruinas y reparación (en el mundo propio) | Un objeto dañado se ve y se repara |
| **C1** | Instantánea del mundo y **asedio asíncrono** contra la zona expuesta, con repetición | Un ataque entre dos cuentas genera un resultado y un vídeo |
| **C2** | Escudos, límites y emparejamiento | Un novato no puede ser atacado por un veterano |
| **C3** | Cooperar y defender (alianzas, roles) | Dos jugadores defienden juntos un bloque |
| **C4** | Asedios en tiempo real por eventos | Dos jugadores conectados a la vez |

## 7. Decisiones abiertas

- ¿Asedio asíncrono con repetición (A) como primera versión?
- ¿Qué está en juego: solo ampliaciones y cámara, o también algo del hogar?
- ¿Las ruinas se reparan siempre, o parte de lo destruido se pierde?
- ¿Una moneda o dos (tokens y puntos)?
- Edad mínima y política de contenido.
- Cómo se defiende un mundo cuando su dueño está desconectado (reglas simples frente a IA).
