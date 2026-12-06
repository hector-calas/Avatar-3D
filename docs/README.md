# Documentación · índice

Qué documento mirar según lo que se busca. El **estado y el orden de trabajo** están en [ROADMAP.md](ROADMAP.md) (única fuente de verdad); el resumen de uso y de código, en el [README](../README.md) del proyecto. Última revisión: 2026-12-06.

Estados: ✅ hecho · 🔶 en curso · 📝 propuesta o diseño (sin código) · 📚 referencia o histórico.

## Specs por pestaña de la interfaz

Tras la reorganización (2026-12-06, [INTERFAZ.md](specs/INTERFAZ.md)): **izquierda = personajes** (Elenco: Avatares; Avatar: Rostro, Cuerpo, Ropa, Emociones, Posturas) y **derecha = todo lo demás** (Mundo: Entorno, Objetos, Cámara; Producción: Acciones, Secuencias, Guion).

| Pestaña (hoy) | Spec | Estado |
|---|---|---|
| Rostro | [TIPOS_DE_CABEZA.md](TIPOS_DE_CABEZA.md) (formas de cabeza) | ✅ solo las formas; **faltan** rasgos, peinados y sexo |
| Cuerpo | [CUERPO_PARAMETRICO.md](specs/CUERPO_PARAMETRICO.md) | ✅ |
| Ropa | — | **sin spec** (solo README) |
| Avatares | [AVATARES.md](specs/AVATARES.md), [COORDENADAS.md](COORDENADAS.md) | ✅ |
| Entorno (antes Escena) | [ESCENARIO.md](specs/ESCENARIO.md), [FONDOS_PARAMETRICOS.md](specs/FONDOS_PARAMETRICOS.md) | ✅ salvo E6 |
| Objetos | [OBJETOS.md](specs/OBJETOS.md) | ✅ |
| Cámara | [CAMARAS.md](specs/CAMARAS.md) | ✅ |
| Guion | [GUION.md](specs/GUION.md) | ✅ G1–G2; falta G3 |
| Emociones | — | **sin spec** (solo README) |
| Posturas | [CUERPO_PARAMETRICO.md](specs/CUERPO_PARAMETRICO.md) §3 | 🔶 parcial: transición y formato corto sin spec propia |
| Acciones | [CAMINAR.md](specs/CAMINAR.md) (caminar, correr, saltar y catálogo de acciones previstas) | 🔶 |
| Secuencias | — | **sin spec** (solo README y [AVATARES.md](specs/AVATARES.md) §6) |

## Lo que no es una pestaña

| Tema | Documento | Estado |
|---|---|---|
| Despliegue en un VPS y biblioteca de la nube | [DESPLIEGUE.md](specs/DESPLIEGUE.md) | ✅ D0; 📝 D1 |
| Organización de la interfaz | [INTERFAZ.md](specs/INTERFAZ.md) | ✅ I1–I3 |
| Producción: varios actores, diálogos con voz, música | [PRODUCCION.md](specs/PRODUCCION.md) | 📝 |
| Multijugador | [MULTIJUGADOR.md](specs/MULTIJUGADOR.md) | 📝 |
| Combate | [COMBATE.md](specs/COMBATE.md) | 📝 |
| Escenarios listos para usar (47) | [ROADMAP_ESCENARIOS.md](ROADMAP_ESCENARIOS.md) | ✅ |
| Formatos de archivo `.json` | — (solo una tabla en el README) | **sin spec** |
| Arquitectura, backend y contratos | [ARQUITECTURA.md](ARQUITECTURA.md), [B0_PUENTE_WS.md](specs/B0_PUENTE_WS.md) | 📝 |
| Avatar FLAME | [PROYECTO_FLAME.md](PROYECTO_FLAME.md) | 📝 |
| Datos de karate | [GOLPES_DE_PUNO.md](GOLPES_DE_PUNO.md), [PATADAS.md](PATADAS.md), [KATA_ANANKU.md](KATA_ANANKU.md) | 📚 |
| Escenarios de fondo (primera idea) | [ESCENARIOS_FONDO.md](specs/ESCENARIOS_FONDO.md) | 📚 superada |

## Cómo escribir o actualizar una spec

Cabecera con **Estado y fecha**, **Criterio de aceptación**, y después el modelo de datos, la interfaz, los **límites**, las **decisiones** y las **fases** con su estado. Lo implementado lleva los valores reales del código; lo propuesto se marca como tal. Al cerrar una tarea se actualiza la spec, el roadmap, el README y `CLAUDE.md` (skill `documentar`). `docs/SSH/` (datos del servidor) no se sube al repositorio ni al despliegue.
