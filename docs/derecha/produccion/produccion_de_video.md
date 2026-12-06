# Spec — Producción: vídeos con varios actores, diálogos con voz y música

> **Estado: propuesta (2026-12-06), sin código.** Recoge el objetivo anunciado para el retablo: **crear vídeos donde intervengan varios avatares, con diálogos de voz sintetizada (TTS) y música**. Parte de lo que ya existe (guion de eventos con tiempo y grabación de vídeo fotograma a fotograma, ver [guion.md](guion.md)) y define qué falta. Es la **línea P** del [roadmap](../../ROADMAP.md); la reorganización de la interfaz que la acompaña está en [interfaz.md](../../transversal/interfaz.md).

**Criterio de aceptación:** un guion (un `.json`) con tres avatares que caminan hasta sus sitios, se dicen frases con su propia voz, con la boca moviéndose mientras hablan, sobre una música, se reproduce en la aplicación y se exporta a un vídeo con el audio mezclado, sin tocar la aplicación entre medias.

## 1. Lo que ya existe

- **Guion** (G1–G2): eventos con tiempo (`b` en pulsos, `t` en ms) con 15 acciones y un `target` por evento (posición en el reparto, `all` o `others`), editor por lista en la pestaña Guion.
- **Vídeo:** `tools/grabar_toma.py` graba fotograma a fotograma con un reloj falso (Playwright) y monta con `ffmpeg`; `tools/grabar_construcciones.py` graba la construcción de escenas. No hay audio.
- **Boca:** el estado facial tiene `speaking`, que mueve la boca sin relación con ningún audio.
- **Varios avatares** (hasta 6) con secuencia y reacciones por avatar; caminar, correr y saltar solo para el seleccionado y por teclado.

## 2. Lo que falta

### 2.1 Actores y acciones en el guion
- **Acciones de movimiento como eventos:** `avatar.walk`, `avatar.run`, `avatar.jump`, `avatar.stop` (el de la marcha) y `avatar.goto` (ir a un punto o a otro avatar; es la fase 3–5 de [acciones.md](acciones.md)). Con `target`.
- **Identificar al actor por nombre**, no solo por posición en el reparto (que cambia al borrar o reordenar).
- **Orientación:** `avatar.look` (girarse hacia un avatar o un objeto), necesaria para los diálogos.
- **Ensayo:** la pestaña Acciones actual (control manual del avatar seleccionado) sigue existiendo como ensayo; las mismas acciones son eventos del guion.

### 2.2 Voz y diálogo
- **Voz por avatar** (sección Voz de la pestaña Avatar): proveedor o archivo de voz, velocidad y tono. Es un rasgo del personaje y viaja en su archivo `.json`.
- **Evento `avatar.say`:** `{ text, voice?, audio?, ms? }`. El texto se sintetiza fuera de la aplicación y el evento guarda la referencia al audio y su duración.
- **Boca sincronizada:** primera fase, abrir y cerrar con el nivel o la duración del audio (`speaking` durante la duración exacta); después, visemes (fase B2 del backend, [arquitectura.md](../../transversal/arquitectura.md)).
- **Libreto:** escribir diálogos en un panel aparte tipo guion de teatro (quién dice qué) que se traduce a eventos `avatar.say` colocados uno tras otro. Decisión abierta (§6).

### 2.3 Música y mezcla
- **Pistas de audio** en el guion: `audio.music { file, start, volume, fadeIn, fadeOut, loop }` y efectos puntuales `audio.sfx`. El BPM del guion sirve para cortar al ritmo de la música.
- **Mezcla al exportar:** voz y música se mezclan con `ffmpeg` al montar el vídeo.

### 2.4 Línea de tiempo y exportación
- **Línea de tiempo visual (G3)** como panel inferior ancho (ver [interfaz.md](../../transversal/interfaz.md) §4): pistas por avatar, cámara, música y diálogo; arrastrar eventos; ver la duración del audio.
- **Exportar:** hoy se hace desde Python; más adelante un botón en la aplicación que lance la grabación (ver «Decisiones abiertas»).
- Texto en pantalla y transiciones (destello, fundido), previstos en guion.md §7.

## 3. Cómo se hace el audio (restricción técnica)

La grabación va con un **reloj falso**: el tiempo lo controla el script, no el navegador. Por eso:
- La voz del navegador (`speechSynthesis`) **no se puede capturar** en la grabación y no es determinista.
- El flujo viable es **offline**: (1) sintetizar el audio de cada línea con un motor de TTS (un servicio en la nube, o uno local en Python como Piper); (2) medir su duración; (3) colocar cada línea en el guion según esa duración; (4) al grabar, la aplicación solo mueve la boca durante ese tiempo; (5) `ffmpeg` mezcla las pistas de voz y música con el vídeo.
- Así el vídeo sale igual en cada grabación y el audio no depende de la velocidad del equipo.
- La síntesis cabe en `tools/` (Python) sin servidor; con el backend (B0/B2) se haría bajo demanda desde la aplicación.

## 4. Fases

| Fase | Contenido | Criterio |
|---|---|---|
| **P0** | Acciones de movimiento y orientación como eventos del guion, con `target` y por nombre | Un guion hace caminar a tres avatares hasta sus sitios |
| **P1** | Voz por avatar y `avatar.say` con audios generados fuera (`tools/tts`); boca por duración | Dos avatares se dicen tres frases con su voz |
| **P2** | Pistas de música y efectos; mezcla con `ffmpeg` al exportar | El vídeo sale con voz y música |
| **P3** | Línea de tiempo visual (G3) | Se ve y se mueve el ritmo de un guion de un vistazo |
| **P4** | Libreto (opcional) y texto y transiciones | Un diálogo escrito como teatro genera los eventos |
| **P5** | Visemes y exportar desde la aplicación | La boca sigue las vocales; un botón lanza la grabación |

## 5. Límites y riesgos

- **Licencias:** las voces sintetizadas, los motores de TTS y la música tienen condiciones de uso que cambian si el vídeo se publica o se vende; hay que revisarlas antes de elegir proveedor.
- **Almacenamiento de audio:** los audios y la música pesan; no deben viajar en el `index.html` ni en el repositorio (`Videos/` ya está fuera de git). Habría que decidir dónde viven y cómo entran en el despliegue.
- **Calidad de la boca:** sin visemes la sincronía es solo «habla / calla»; con varios idiomas, cada uno tiene sus propias vocales.
- **Un solo reloj:** hoy las secuencias de los avatares y la cámara llevan temporizadores independientes (camara.md §4); una producción exacta pide la línea de tiempo común (P3).

## 6. Decisiones abiertas

- **Voz local o en la nube** (calidad, coste, licencia, privacidad del texto).
- **Libreto aparte o diálogos dentro del guion.**
- **Dónde viven los audios y la música** (carpeta propia, biblioteca de la nube, servidor).
- **Idiomas** de las voces.
- **Exportar desde la aplicación:** grabación con la propia aplicación (captura del lienzo y audio) frente a mantener la herramienta externa.
