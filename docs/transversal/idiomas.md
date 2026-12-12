# Idiomas: sistema multilingüe nativo

> Estado: 📝 **especificación** (2026-12-12). Nada construido salvo el germen actual: `src/i18n.js` (solo la página de inicio, es/en/fr, textos dentro del propio código).
> Decisión de partida: **añadir un idioma = añadir un archivo JSON**. Ningún cambio de código, ni de lista, ni de compilación.

## 1. Principios
1. **Un archivo por idioma**, todos con el mismo formato. El español es el **idioma base** (fuente de la verdad): define qué claves existen.
2. **Descubrimiento automático.** La aplicación y el servidor listan los idiomas leyendo la carpeta; el selector de idioma se construye solo con lo que encuentra.
3. **Nada de texto de usuario en el código.** Los componentes piden claves; los catálogos guardan **ids** y no frases.
4. **Los datos guardados no dependen del idioma.** Un `.json` de avatar, postura, escena o guion guarda ids (`'sphere'`, `'disc'`), nunca «Esfera» ni «Disco». Se comprueba antes de migrar (§9).
5. **Respaldo en cadena.** Falta una clave en `pt-BR` → `pt` → idioma base (`es`) → la propia clave visible. Un idioma a medias funciona.
6. **Cualquier escritura.** Plurales, números y fechas por `Intl` (reglas CLDR) y dirección del texto por idioma, para que el árabe o el hebreo no exijan rehacer nada (§7).

## 2. Archivos
```
src/locales/
  es.json      ← idioma base (todas las claves)
  en.json
  fr.json
  <código>.json   ← un idioma nuevo = un archivo (código BCP 47: pt, pt-BR, de, ja, ar…)
```
Cada archivo:
```json
{
  "_meta": {
    "code": "pt-BR",
    "name": "Português (Brasil)",     // en su propio idioma: lo que se ve en el selector
    "short": "PT",                      // para el botón compacto
    "dir": "ltr",                       // "ltr" o "rtl"
    "status": "draft",                  // "ready" | "draft": un borrador se marca en el selector
    "translator": "..."
  },
  "home.tagline": ["Cria personagens.", "Constrói mundos.", "Conta histórias."],
  "home.enter": "Entrar",
  "face.eyes.count": { "one": "{n} olho", "other": "{n} olhos" },
  "cat.eyes.cat": "De gato"
}
```
- **Claves planas con puntos**, agrupadas por prefijo: `home.*`, `app.*` (barras, botones del lienzo), `panel.<pestaña>.*`, `cat.<catálogo>.<id>` (nombres de tipos de ojos, peinados, pisos, fondos…), `param.<nombre>` (etiquetas de parámetros), `err.<código>` (errores del servidor), `mail.*` (correos), `legal.*`.
- **Valores:** texto, **lista** (para varias líneas), u **objeto de plurales** con las categorías CLDR del idioma (`zero`, `one`, `two`, `few`, `many`, `other`; basta con las que el idioma use).
- **Marcadores:** `{n}`, `{nombre}`. Se comprueban: la traducción debe tener los mismos que el original.
- **Etiquetas simples** dentro de un texto (`<b>…</b>`, `<a>…</a>`) solo de una lista corta y cerrada; nada de HTML libre.

## 3. Cómo se carga
- Vite descubre los archivos con `import.meta.glob('./locales/*.json')` (cada uno es un módulo **perezoso**): solo se descarga el idioma activo y el base. En el despliegue, `deploy/preparar.ps1` los copia a `datos/locales/` y el índice `locales.json` se genera solo; añadir un idioma sin recompilar la aplicación es posible si se sirven como datos y no como módulos (decisión de §10).
- API mínima, igual para todo el código:
  - `t('clave', { n: 3 })` — texto; con plural si el valor es un objeto.
  - `useT()` — gancho de React; vuelve a pintar al cambiar de idioma.
  - `tc('eyes', id)` — atajo de catálogo: `cat.eyes.<id>`, con la etiqueta antigua como último recurso.
  - `fmt.number`, `fmt.date`, `fmt.list` — envoltorios de `Intl`.
- **Cambio en caliente:** sin recargar la página (el estado de la escena no se toca).
- **Elección del idioma:** 1) el de la cuenta (`idioma` en la tabla `cuentas`); 2) si no hay cuenta, el guardado en el navegador (clave `avatar3d.lang`, es una comodidad, no un dato del jugador); 3) `navigator.languages` con la coincidencia más cercana (`pt-PT` → `pt`); 4) español. Ajustes tiene el selector.

## 4. Servidor
- **Errores como códigos.** `HTTPException(detail="correo_en_uso")`; la aplicación lo traduce con `err.<código>`. El servidor no devuelve frases (hoy hay ~95 mensajes en español en `servidor.py`, `micuenta.py` y `mundos.py`).
- **Correos** (`correo.py`): plantillas en `backend/idiomas/<código>.json` con el mismo formato (`mail.verify.subject`, `mail.verify.body`…), descubiertas por carpeta. El idioma sale de la cuenta (`cuentas.idioma`, migración nueva) o, al registrarse, de la cabecera `Accept-Language`/del idioma que mandó la interfaz.
- **Textos legales (hechos en es, en y fr, 2026-12-12, borradores sin revisar)**: `deploy/legal/<código>/condiciones.html` y `privacidad.html`, publicados en `/legal/<código>/…`. nginx sirve el español si un idioma no tiene los suyos y redirige las direcciones antiguas (`/condiciones.html`, `/privacidad.html`). Los enlaces de la aplicación salen de `legalUrl(página, idioma)` (`i18n.js`). Las traducciones en/fr llevan un aviso de «traducción no oficial: prevalece la versión española». La traducción legal **debe revisarla una persona**: un idioma sin ella lleva `status: "draft"` y la aplicación muestra la versión en español como vinculante.
- La versión de las condiciones (`condiciones_version`) vale para todos los idiomas.

## 5. Catálogos y datos
- Los catálogos (`parts.js`, `hair.js`, `floors.js`, `backgrounds.js`, `scriptArgs.js`, `stances.js`, `lights.js`, `clothes.js`…) conservan **ids y parámetros**; su `label` desaparece del código y pasa a `cat.<catálogo>.<id>` en los JSON. Las etiquetas de parámetros, `param.<nombre>`.
- **Contenido de ejemplo** (nombres de posturas, escenas, piezas, secuencias de `datos/`): el nombre puede ser un texto o un objeto `{ "es": "…", "en": "…" }` (la función `tr(valor)` elige y cae en el primero que haya). Lo que crea el jugador no se traduce.
- **Guion** (`script.js`): los eventos usan ids; el texto que dicen los avatares (`avatar.speak`) es contenido, no interfaz, y no se traduce.

## 6. Herramientas (`tools/idiomas/`)
| Herramienta | Qué hace |
|---|---|
| `extraer.py` | recorre `src/` y saca los textos en español del código a `es.json` con una clave propuesta (para la migración inicial; no se usa después) |
| `nuevo.py <código>` | crea `locales/<código>.json` con todas las claves del español, con el valor vacío o copiado y `status: "draft"`; opcional: lo rellena con una traducción asistida por IA para revisar |
| `comprobar.py` | por idioma: cobertura (% de claves), claves que faltan o sobran, marcadores `{n}` que no coinciden, plurales incompletos para ese idioma (con `Intl.PluralRules`), etiquetas HTML no permitidas; **falla** si el español tiene una clave sin usar o el código usa una clave inexistente |
| `uso.py` | claves sin usar y textos sueltos sin clave que se hayan colado en el JSX (como `comprobar_docs.py` hace con la documentación) |
Va enganchado al flujo de trabajo igual que `comprobar_docs.py`: se pasa antes de cerrar una tarea que añada textos.

## 7. Interfaz: lo que hay que tolerar
- **Longitud:** el alemán y el francés alargan un 30–40 % los textos. Botones, chips y encabezados de sección deben crecer o cortar con puntos suspensivos y tener el texto completo en `title`; nada de anchos fijos pegados al español.
- **Escritura de derecha a izquierda:** `<html dir>` y `lang` los pone el idioma activo. El CSS pasa de `left/right/margin-left` a **propiedades lógicas** (`inline-start`, `margin-inline-start`…) en lo nuevo y en lo que se toque. Las barras (`sidebar-left`/`sidebar-right`) son una decisión de diseño: *espejarlas o dejarlas* (propuesta: dejarlas, porque son «personajes» y «todo lo demás», no izquierda y derecha como tal). El 3D y los ejes no se espejan.
- **Fuentes:** la del sistema cubre casi todo; para CJK y árabe se confía en la del sistema operativo (sin descargar fuentes, rapidez y privacidad).
- **Ordenar y buscar:** con `Intl.Collator` del idioma.
- **Interpolación:** nunca concatenar frases (`'Tienes ' + n + ' objetos'`); en otros idiomas el orden cambia.

## 8. Qué no se traduce
Documentación (`docs/`, español), nombres de marca (Avatar 3D, oriontales.com), ids, nombres de archivos, registros del servidor y mensajes de depuración, y el contenido del usuario.

## 9. Fases
| Fase | Qué | Cómo se prueba |
|---|---|---|
| **L0** | Motor (`t`, `useT`, `tc`, `fmt`, carga perezosa, descubrimiento, cadena de respaldo) y formato de los JSON; pasar la **página de inicio** actual (es/en/fr) al formato nuevo; `comprobar.py` | idioma nuevo de prueba (p. ej. `pt` con 3 claves) aparece solo en el selector; cambio en caliente |
| **L1** | Interfaz de la aplicación: barras, botones del lienzo, Ajustes, menú Archivo, paneles (una pestaña por tanda) | capturas por idioma y por pestaña; `uso.py` sin textos sueltos |
| **L2** | Catálogos: ids + `cat.*` (primero comprobar que ningún archivo guardado depende de la etiqueta) | abrir en otro idioma un `.json` guardado en español y viceversa |
| **L3** | Servidor: errores como códigos, correos por idioma, columna `idioma` y selector en Ajustes | pruebas de `backend/` con cabeceras de idioma |
| **L4** | Textos legales por idioma y revisión humana | revisión legal |
| **L5** | Contenido de ejemplo con `{es, en…}`; derecha-a-izquierda (propiedades lógicas, `dir`) | captura en un idioma RTL de prueba |

Un idioma nuevo después de L0–L3 solo necesita el archivo; L4 (legal) es lo único que no es automático.

## 10. Decisiones abiertas
- **Idiomas iniciales:** español (base), inglés y francés (los que ya hay). ¿Más al lanzar? (portugués, alemán…)
- **Módulos o datos:** si los idiomas son módulos de Vite (los empaqueta el compilador) o archivos servidos tal cual (se pueden añadir en el servidor sin recompilar). Propuesta: **datos servidos** en producción, módulos en desarrollo, con la misma carga.
- **Traducción asistida:** la herramienta `nuevo.py` puede generar un borrador con IA; propuesta: siempre `draft` hasta que una persona lo revise.
- **Umbral para mostrar un idioma:** ¿solo los completos (≥ 95 %) o también los borradores marcados? Propuesta: borradores visibles con la etiqueta «beta».
- **Barras en RTL:** espejar o no (§7).
- **Idioma de la voz y los subtítulos en vídeo** (producción): es contenido y va con la historia, no con la interfaz; se decide en `produccion_de_video.md`.
