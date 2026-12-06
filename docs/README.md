# Documentación · índice

Qué documento mirar según lo que se busca. El **estado y el orden de trabajo** están en [ROADMAP.md](ROADMAP.md) (única fuente de verdad); el resumen de uso y de código, en el [README](../README.md) del proyecto. Última revisión: 2026-12-06.

Estados: ✅ hecho · 🔶 en curso · 📝 propuesta o diseño (sin código) · 📚 referencia o histórico.

## Specs por pestaña de la interfaz

Tras la reorganización (2026-12-06, [interfaz.md](transversal/interfaz.md)): **izquierda = personajes** (Elenco: Avatares; Avatar: Rostro, Cuerpo, Ropa, Emociones, Posturas) y **derecha = todo lo demás** (Mundo: Entorno, Objetos, Cámara; Producción: Acciones, Secuencias, Guion).

| Pestaña (hoy) | Spec | Estado |
|---|---|---|
| Rostro | [tipos_de_cabeza.md](izquierda/avatar/tipos_de_cabeza.md) (formas de cabeza) | ✅ solo las formas; **faltan** rasgos, peinados y sexo |
| Cuerpo | [cuerpo.md](izquierda/avatar/cuerpo.md) | ✅ |
| Ropa | — | **sin spec** (solo README) |
| Avatares | [avatares.md](izquierda/elenco/avatares.md), [coordenadas.md](transversal/coordenadas.md) | ✅ |
| Entorno (antes Escena) | [entorno.md](derecha/mundo/entorno.md), [fondos_parametricos.md](derecha/mundo/fondos_parametricos.md) | ✅ salvo E6 |
| Objetos | [objetos.md](derecha/mundo/objetos.md) | ✅ |
| Cámara | [camara.md](derecha/mundo/camara.md) | ✅ |
| Guion | [guion.md](derecha/produccion/guion.md) | ✅ G1–G2; falta G3 |
| Emociones | — | **sin spec** (solo README) |
| Posturas | [cuerpo.md](izquierda/avatar/cuerpo.md) §3 | 🔶 parcial: transición y formato corto sin spec propia |
| Acciones | [acciones.md](derecha/produccion/acciones.md) (caminar, correr, saltar y catálogo de acciones previstas) | 🔶 |
| Secuencias | — | **sin spec** (solo README y [avatares.md](izquierda/elenco/avatares.md) §6) |

## Lo que no es una pestaña

| Tema | Documento | Estado |
|---|---|---|
| Despliegue en un VPS y biblioteca de la nube | [despliegue.md](transversal/despliegue.md) | ✅ D0; 📝 D1 |
| Organización de la interfaz | [interfaz.md](transversal/interfaz.md) | ✅ I1–I3 |
| Producción: varios actores, diálogos con voz, música | [produccion_de_video.md](derecha/produccion/produccion_de_video.md) | 📝 |
| Multijugador | [multijugador.md](transversal/multijugador.md) | 📝 |
| Combate | [combate.md](derecha/produccion/combate.md) | 📝 |
| Escenarios listos para usar (47) | [escenarios_listos.md](derecha/mundo/escenarios_listos.md) | ✅ |
| Formatos de archivo `.json` | — (solo una tabla en el README) | **sin spec** |
| Arquitectura, backend y contratos | [arquitectura.md](transversal/arquitectura.md), [b0_puente_ws.md](transversal/b0_puente_ws.md) | 📝 |
| Avatar FLAME | [proyecto_flame.md](transversal/proyecto_flame.md) | 📝 |
| Datos de karate | [golpes_de_puno.md](izquierda/avatar/posturas/golpes_de_puno.md), [patadas.md](izquierda/avatar/posturas/patadas.md), [kata_ananku.md](izquierda/avatar/posturas/kata_ananku.md) | 📚 |
| Escenarios de fondo (primera idea) | [escenarios_fondo.md](historico/escenarios_fondo.md) | 📚 superada |

## Cómo escribir o actualizar una spec

Cabecera con **Estado y fecha**, **Criterio de aceptación**, y después el modelo de datos, la interfaz, los **límites**, las **decisiones** y las **fases** con su estado. Lo implementado lleva los valores reales del código; lo propuesto se marca como tal. Al cerrar una tarea se actualiza la spec, el roadmap, el README y `CLAUDE.md` (skill `documentar`). `docs/SSH/` (datos del servidor) no se sube al repositorio ni al despliegue.
