# Móvil: aplicación propia y límites de la web

> Estado: 📝 **propuesta** (2026-12-12). Nada de esto está construido. Solo la página de inicio está comprobada en móvil (390 px, sin desbordes).

## Decisión registrada
- **Hace falta una aplicación móvil.** La interfaz de edición actual no se puede usar en un teléfono y es improbable que una web adaptada llegue a ser cómoda. La web móvil se tratará como **visor** (ver mundos, reproducir historias, entrar a la cuenta); la **edición completa** vive en el ordenador y, más adelante, en la aplicación.
- Motivo: no es solo cuestión de diseño responsive. Son límites de la plataforma web en teléfonos (abajo) y de cómo está hecha la aplicación (pensada para ratón y teclado).
- Esta decisión no cambia el orden de los siete objetivos (`ROADMAP.md`): el móvil entra como pieza transversal, después de que el objetivo 1 sea usable y antes de monetizar (el público de pago estará en el móvil).

## Dónde estamos (medido en el código, 2026-12-12)
| Aspecto | Estado |
|---|---|
| Girar y acercar con los dedos | ✅ `OrbitControls` ya admite táctil |
| Etiqueta `viewport` | ✅ |
| Página de inicio | ✅ responsive (8 reglas `@media` en `home.css`) |
| Resto de la interfaz | ❌ una sola regla `@media (max-width: 860px)` en `styles.css`: apila las dos barras laterales (32 % de alto cada una) y deja un lienzo pequeño |
| Mover objetos y avatares | ❌ mantener **G**; subir y bajar con **Z** (`useGroundDrag.js`) |
| Capturar islas | ❌ mantener **C** 1,5 s (`Stage.jsx`) |
| Caminar, correr, saltar, girar | ❌ W/↑, Mayús+W, Espacio, A/D (`useWalkKeys.js`) |
| Deshacer y rehacer | ❌ Ctrl+Z / Ctrl+Y (`App.jsx`) |
| Dos barras de iconos y paneles anchos | ❌ no caben en vertical |
| Zonas táctiles de 44 px, `dvh`, zona segura | ❌ no hay |
| Rendimiento en teléfonos reales | ❓ sin medir (hasta 8 luces puntuales, sombras, `index.html` de ~1,6 MB) |

## Límites de la web en el móvil
- **Memoria y WebGL:** los navegadores móviles matan pestañas con mucha memoria (sobre todo iOS Safari); una escena con muchos objetos y varios avatares puede reiniciarse sola.
- **Guardar y cargar `.json`:** descargar y elegir archivos es torpe en móvil; la aplicación guarda todo a archivo.
- **Pantalla completa y orientación:** iPhone no ofrece la API de pantalla completa; las barras del navegador cambian la altura útil.
- **Audio y vídeo:** el sonido solo arranca tras un gesto, y exportar vídeo en el navegador es pesado (hoy se graba fuera, con `tools/grabar_toma.py`).
- **Sin teclado ni ratón:** todo lo que hoy es «mantener una tecla» necesita otro diseño, no solo botones más grandes.
- **Sin segundo plano:** una pestaña que se oculta se detiene.

## Camino propuesto
1. **M0 · Medir.** Abrir la aplicación en un móvil real (túnel o `oriontales.com`) y automatizar un emulador táctil en Playwright con la CPU limitada. Sacar: fotogramas por segundo, memoria y si la escena sobrevive. **Sin esto no se decide el resto.**
2. **M1 · Visor web.** Mundos y escaparate a pantalla completa, reproducir historias y coreografías, entrar a la cuenta y ver «Mis mundos». Un joystick virtual y un botón de salto para caminar. Sin edición.
3. **M2 · Empaquetar como aplicación.** Primera opción: **Capacitor** (envoltorio nativo de la misma aplicación React + three.js; instalable desde las tiendas, con archivos y compartir nativos, pantalla completa y sonido bajo control). Reutiliza todo el código. Alternativas descartadas por ahora: reescribir en nativo o en un motor de juego (coste muy alto).
4. **M3 · Interfaz táctil de edición.** Un solo panel a la vez como hoja inferior, lienzo a pantalla completa, modos «Mover», «Subir» y «Capturar» (sustituyen a G, Z y C) y botones de deshacer y rehacer.
5. **M4 · Pulido.** Sombras y luces reducidas en teléfonos lentos, teclado en pantalla para los campos, orientación, gestos.

## Lo que el servidor debe tener en cuenta
- La sesión es por **cookie** (`avatar3d_sesion`). Dentro de un envoltorio nativo hay que probar que la cookie persiste y que `/api` admite el origen de la aplicación (CORS, dominio); si no, hará falta una sesión por *token* para la aplicación.
- La CSP actual (`deploy/nginx.conf`) y el botón de Google (necesita su propio flujo en nativo) hay que revisarlos.
- Las tiendas exigen política de privacidad, borrado de la cuenta dentro de la aplicación (ya existe) y, si se vende dentro, sus propias comisiones y reglas (afecta al objetivo 5, monetización).

## Preguntas abiertas
- ¿Solo ver y mostrar, o también editar desde el móvil? (decide si se llega a M3).
- ¿Primero Android, primero iPhone, o ambos? (Capacitor cubre los dos; las tiendas, no).
- ¿La aplicación móvil es gratuita como visor y el taller de pago? (objetivo 5).
