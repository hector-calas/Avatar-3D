# Spec — Asistente de IA: un agente que maneja el retablo con prompts

> **Estado: propuesta (2026-12-06), sin código.** Idea: el sistema debe poder **asistirse con IA**; los usuarios entran con **su propia clave de API** (BYOK) y un **agente que conoce todas las funciones** permite crear **a base de prompts o a mano**. Es la capa de usuario de la línea **B** del [roadmap](../ROADMAP.md) (control por IA, [arquitectura.md](arquitectura.md)). El orden acordado la dejaba al final; esta idea sube de prioridad el **contrato de herramientas**, no el backend completo.

**Criterio de aceptación (primera versión):** el usuario introduce su clave, escribe «un salón con dos avatares que se saludan» y el agente construye la escena con las mismas órdenes que usaría un humano; el usuario ve el resultado, lo corrige con otro prompt o a mano, y todo se puede deshacer con Ctrl+Z.

## 1. Principio: mismas órdenes para el humano y la IA

- El agente no toca el estado directamente: usa **herramientas** (*tool use*) que equivalen a las órdenes que da la interfaz: los **eventos del guion** (`avatar.play`, cámara, emoción, objetos…, [guion.md](../derecha/produccion/guion.md), contrato pensado para la IA) y las **operaciones de construcción** (`add`/`del`/`set`, [objetos.md](../derecha/mundo/objetos.md)).
- Lo que hace la IA queda en el **registro de construcción**: se deshace, se repite y se graba.
- En la nube ([modelo_de_datos_en_la_nube.md](modelo_de_datos_en_la_nube.md)) el servidor valida cada orden como la de un humano (cuotas, límites, propiedad): **la IA no tiene más permisos que el jugador**.

## 2. Que el agente conozca todas las funciones

- **Catálogo de herramientas generado** del código y de las specs (el comprobador de [docs/README.md](../README.md) ya cruza pestañas, secciones y módulos): nombre, parámetros con rangos y descripción.
- **Documento de conocimiento** breve: qué hay, límites (sin cuevas, sin manos, sin colisión lateral…), ejemplos de prompts. Se actualiza con cada funcionalidad nueva (skill `documentar`).
- **Retroalimentación visual:** el agente recibe una captura del lienzo para ver y corregir (lo que hoy hace `verificar-visual`).

## 3. Claves del usuario (BYOK)

| Opción | Cómo es | Pros / contras |
|---|---|---|
| **A. Directo desde el navegador** | La clave vive solo en memoria o `sessionStorage` y se llama al proveedor desde el cliente | Simple y privado; la clave queda expuesta al cliente; sin límites ni registro nuestros; sirve antes de tener servidor |
| **B. Por el servidor** | Proxy que guarda la clave cifrada o la pide cada sesión | Límites, registro y agente en el servidor; más responsabilidad |

- Con BYOK **el coste de la IA lo paga cada usuario**. Podría haber también un plan con IA incluida pagada con tokens ([economia.md](economia.md)).
- La clave no es dato del usuario de escena: no se guarda en `.json` ni en `localStorage` (regla del proyecto).
- Proveedor: Claude primero; capa común para otros después.

## 4. Riesgos

- Un agente que construye mal (fuera de límites, escenas rotas): validación y deshacer.
- **Inyección de instrucciones:** el texto de un mundo ajeno no debe tratarse como órdenes para el agente.
- Costes impredecibles para el usuario: límite de pasos por petición y aviso previo.
- Dependencia de las herramientas bien descritas: si el catálogo se queda atrás, el agente falla.

## 5. Fases propuestas

| Fase | Contenido | Criterio |
|---|---|---|
| **IA0** | Catálogo de herramientas generado (contrato versionado) | Cada función del retablo tiene su herramienta descrita |
| **IA1** | Panel de chat en el navegador con clave propia (opción A) sobre el retablo actual | Un prompt construye una escena y se deshace |
| **IA2** | Retroalimentación visual (capturas) y corrección en bucle | El agente corrige un fallo que ve |
| **IA3** | Agente en el servidor (opción B), límites y registro | Mismo prompt desde otro equipo |
| **IA4** | Dirección de vídeo (guion, cámara, diálogos), [produccion_de_video.md](../derecha/produccion/produccion_de_video.md) | Un prompt produce un guion rodable |

## 6. Decisiones abiertas

- Navegador o servidor (§3) para empezar.
- Qué proveedor y qué modelo por defecto.
- Qué puede hacer el agente sin confirmar y qué pide permiso (borrar, gastar tokens).
- Límite de pasos y de coste por petición.
- Formato del catálogo y dónde se genera.
