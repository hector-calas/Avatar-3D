# Spec — Lienzo, botones del lienzo y teclado

> **Estado: hecho (2026-12-06).** No es una pestaña: es lo que hay **en el centro** de la aplicación y fuera de las barras laterales. Código en `Stage.jsx` (lienzo, cámara, ejes, selección), `App.jsx` (botones y atajos), `AxesGizmo.jsx`, `state/randomize.js`, `state/useWalkKeys.js` y `useGroundDrag.js`. Esta spec reúne lo que antes estaba en la tabla de Interfaz del README.

**Criterio de aceptación:** el usuario ve y orbita la escena, cambia de vista con un clic, restaura el avatar base o genera uno al azar, selecciona y mueve avatares y objetos con el ratón, y controla al avatar seleccionado con el teclado, sin tener que abrir ningún panel.

## 1. Interfaz: elementos del lienzo

| Elemento | Qué hace | Código |
|---|---|---|
| **Lienzo 3D** | Escena con órbita (sin desplazamiento lateral, distancia 3,6–200). Clic selecciona un avatar o un objeto | `Stage.jsx` |
| **Insignia** (arriba al centro) | La emoción actual del avatar seleccionado | `App.jsx` |
| **Ejes de referencia** (arriba a la derecha) | X derecha, Y hacia dentro, Z arriba (diestros); ayudas de edición ocultables en la pestaña Cámara | `AxesGizmo.jsx` |
| **☰ Archivo** (arriba a la izquierda) | Menú de guardar y cargar ([archivo.md](archivo.md)) | `panels/FileMenu.jsx` |
| **↺ Base** | Restaura el avatar, la expresión y el fondo por defecto, vuelve a un solo avatar, detiene secuencias, cámara y guion, y vacía cámara y guion | `App.jsx` (`resetToBase`) |
| **Botón de vista** | Cicla entre `◎ Cara`, `◉ Busto`, `⬜ Completo` (por defecto) y `▭ Escenario` (abarca todo el suelo, para varios avatares); también en Cámara → «Vistas de fábrica» | `VIEWS` en `Stage.jsx` |
| **Típico / Variado / Libre** (ahora en Avatares → Reparto) | Generan un avatar aleatorio | `state/randomize.js` |
| **Pista de abajo** | «Mantén G y arrastra para mover · Z para subir o bajar» (cambia al mantener la tecla) | `Stage.jsx` |

## 2. Aleatorio

- **Típico:** distribución normal alrededor de cada forma, picks ponderados, nunca falta ningún rasgo.
- **Variado:** igual, pero pueden faltar pelo, cejas, boca, nariz u orejas.
- **Libre:** todo uniforme al azar, incluido el perfil de anchura.
- No toca la barba, el bigote ni el cuerpo (el guion puede cambiar también las proporciones: `avatar.random` con `body: true`). Sin semilla: cada pulsación es distinta.

## 3. Teclado y ratón

Con «Controlar con el teclado» activo (pestaña Acciones, por defecto) y sin escribir en un campo ni pulsar Ctrl, Alt o Meta:

| Tecla | Efecto | Dónde está definido |
|---|---|---|
| **W** / **↑** | Camina mientras se mantenga | [acciones.md](../derecha/produccion/acciones.md) |
| **Mayús + W** | Corre | ídem |
| **Espacio** | Salta | ídem |
| **A** / **←**, **D** / **→** | Giran al avatar seleccionado a la izquierda / derecha (100°/s) | ídem |
| **Ctrl+Z**, **Ctrl+Y** (o Ctrl+Mayús+Z) | Deshacer / rehacer los cambios de objetos, **solo en la pestaña Objetos** | [objetos.md](../derecha/mundo/objetos.md) |
| **G** + arrastrar | Mover un objeto o avatar sobre el suelo | ídem |
| **Z** + arrastrar | Subir o bajar un objeto (altura) | ídem |
| **Clic** / **Mayús + clic** | Seleccionar un avatar u objeto / añadir a la selección (piezas) | ídem y [avatares.md](../izquierda/elenco/avatares.md) |

## 4. Límites

- La órbita no se desplaza lateralmente y su distancia está acotada (3,6–200). La elevación va de **5° sobre el horizonte a 90°** (vista cenital): no se puede pasar por debajo del suelo (`Stage.jsx`, 2026-12-06).
- El teclado actúa solo sobre el avatar seleccionado y es relativo al avatar, no a la cámara.
- Con una flecha pulsada y un deslizador enfocado, el deslizador también se mueve (las flechas giran al avatar).
- Los botones del lienzo no se pueden reordenar ni ocultar.

## 5. Pendiente

- Teclado relativo a la cámara; teclas para ir despacio.
- Combate: teclas de puño, patada y bloqueo ([combate.md](../derecha/produccion/combate.md)).
