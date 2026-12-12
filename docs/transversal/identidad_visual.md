# Identidad visual

> Estado: 🔶 **aplicada a la aplicación** (2026-12-12, sin commit aún): `src/tokens.css` (tokens) + `src/styles.css` migrado; falta la página de inicio (sigue con sus colores escritos a mano, idénticos a los tokens) y Ajustes/confirmación. Base: la página de inicio (`src/home/home.css`), que es la referencia. La aplicación (`src/styles.css`) todavía usa otra paleta y habrá que migrarla (§9).
> Los valores marcados «real» están sacados del código actual; los marcados «propuesto» son decisiones por confirmar.

## 1. Idea
**Un estudio de cine nocturno donde los personajes cobran vida.** Fondo casi negro azulado, luz cálida que sale de los personajes y de lo que se puede pulsar, superficies de cristal oscuro. Cinematográfico, cercano, no técnico. La herramienta debe parecer una extensión del escaparate, no otro producto.

Cuatro rasgos que la identifican:
1. **Noche azulada + luz cálida.** El fondo es frío y oscuro; todo lo importante (marca, acción principal, selección) brilla en melocotón-coral.
2. **Cristal.** Las superficies son semitransparentes y dejan ver la escena detrás.
3. **Formas redondeadas.** Píldoras para acciones y etiquetas; tarjetas con radios grandes.
4. **Movimiento que sube.** Las cosas aparecen deslizándose hacia arriba con desaceleración; nada rebota ni parpadea (salvo el punto rojo de «grabando»).

## 2. Color

### 2.1 Fundamentos (real, de la página de inicio)
| Token (propuesto) | Valor | Uso |
|---|---|---|
| `--fondo` | `#070a12` | fondo de pantalla, velo, carga |
| `--fondo-velo` | `rgba(6,9,18, .9 → 0)` | degradados para que el texto se lea sobre el 3D |
| `--cristal` | `rgba(12,16,28, .72)` | tarjetas y formularios (`.55` en elementos pequeños, `.6` en conmutadores) |
| `--cristal-hover` | `rgba(30,38,62, .7)` | elemento de cristal al pasar el ratón |
| `--cristal-activo` | `rgba(40,30,40, .78)` | elemento seleccionado (tinte cálido) |
| `--borde` | `rgba(255,255,255, .10 – .16)` | borde de cristal (`.28` en botones secundarios, `.2` en campos) |
| `--campo` | `rgba(255,255,255, .08)` | fondo de campos de texto |
| `--degradado-pantalla` | `radial #2a3a63 → #121a30 55% → #070a12` | fondo sin 3D (sin WebGL) y pantalla de confirmación |

### 2.2 Texto (real)
| Token | Valor | Uso | Contraste sobre fondo |
|---|---|---|---|
| `--texto` | `#f3f5fb` | títulos y texto principal | 18,2 |
| `--texto-2` | `#cfd6e8` | subtítulos y párrafos | 13,6 |
| `--texto-3` | `#aab4cc` | etiquetas de campos, enlaces, botón fantasma | 9,1 (sobre cristal) |
| `--texto-4` | `#98a3bd` | notas | 7,5 |
| `--texto-5` | `#8d97b0` | rótulos en mayúsculas | 6,8 |
| `--texto-6` | `#6f7a94` | versión, avisos legales | **4,6, justo en el límite**; solo para texto secundario no esencial |

### 2.3 Marca y acento (real)
| Token | Valor | Uso |
|---|---|---|
| `--marca-1` | `#ffd9a8` | melocotón claro (inicio del degradado) |
| `--marca-2` | `#ff9a6a` | coral (centro; foco de campos, borde de selección) |
| `--marca-3` | `#ff7f9a` – `#ff6f9a` | rosa (final del degradado) |
| `--marca-4` | `#d9577a` | rosa profundo (solo en el icono de marca) |
| `--degradado-marca` | `135deg, marca-1 → marca-2 60% → marca-3` | botón principal, píldora activa, viñetas, barras de progreso |
| `--degradado-titulo` | `90deg, #ffd9a8 → #ff8f6a 55% → #ff6f9a` | segunda línea del título (texto con degradado) |
| `--brillo-marca` | `rgba(255,130,100, .4 – .6)` | sombra de luz bajo el botón principal y las viñetas |
| `--acento-texto` | `#ffb084` / `#ffcba0` | sobrerrótulos (kicker), títulos de tarjetas (contraste 11,1) |
| `--aviso-pildora` | `#ffd24a` | insignias «nuevo», enlaces legales y **anillo de foco** (contraste 13,7) |

Texto sobre el degradado de marca: `#1a0f0a` (contraste 7,8 – 14,1 según el tramo).

### 2.4 Estados
| Estado | Real o propuesto | Valores |
|---|---|---|
| Error | real | texto `#ffd0d0`, fondo `rgba(220,60,70,.22)`, borde `rgba(255,110,120,.4)` |
| Éxito / confirmado | real | texto `#e9fff0` o `#aef0c8`, fondo `rgba(30,120,70,.85)`, borde `rgba(110,230,160,.5)` |
| Atención | real | texto `#ffe9d0`, fondo `rgba(150,90,20,.85)`, borde `rgba(255,190,110,.5)` |
| Grabando | real | `#ff5a5a`, parpadeo en 2 pasos (único elemento que parpadea) |
| Información | **propuesto** | `#8fb4ff` (ya se usa en el indicador de carga); cubre el papel del azul actual de la aplicación |

### 2.5 Reglas de uso
- **Un solo acento por pantalla**: lo cálido es lo que se puede pulsar o está seleccionado. El azul solo informa.
- El degradado de marca es **escaso**: botón principal, un elemento activo, un titular. No se usa en fondos de panel.
- Los colores del 3D (piel, ropa, objetos, fondos de escena) son de **contenido** y no forman parte de la identidad.

## 3. Tipografía
- **Familia:** la del sistema (`system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`), igual que ahora. Sin descargar fuentes (rapidez, privacidad, móvil). Para algo más característico en el futuro: una sola fuente de títulos (propuesto, a decidir).
- **Escala (real, de la página de inicio):**
  | Rol | Tamaño | Peso | Detalle |
  |---|---|---|---|
  | Titular | `clamp(32px, 5vw, 62px)` | 800 | interlineado 1,04; tracking −0,02 em |
  | Titular de tema | `clamp(28px, 4vw, 48px)` | 800 | |
  | Título de tarjeta | 22 px | 700 | |
  | Subtítulo | `clamp(14px, 1.5vw, 17px)` | 400 | interlineado 1,55 |
  | Cuerpo | 14,5 px | 400 | |
  | Etiqueta de campo | 12 px | 600 | tracking +0,03 em |
  | Sobrerrótulo | 12 px | 700 | mayúsculas, tracking +0,16 em, color `--acento-texto` |
  | Rótulo | 11 px | 400 | mayúsculas, tracking +0,12 em |
  | Botón | 15 px (13 px el fantasma) | 700 (600) | |
  | Nota legal | 11–12 px | 400 | |
- **Mínimo en móvil:** 14 px para texto que se lee y 11 px solo para rótulos (propuesto).

## 4. Forma, borde y sombra
| Elemento | Radio | Borde | Sombra |
|---|---|---|---|
| Botón y etiqueta | 999 px (píldora) | 1 px `--borde` | principal: `0 8px 28px` marca |
| Tarjeta grande | 18 px | 1 px `.16` | `0 20px 60px rgba(0,0,0,.45)` |
| Tarjeta de lista | 14 px | 1 px `.10` | activa: halo de 1 px + `0 8px 30px` marca |
| Campo | 10 px | 1 px `.20` | foco: borde coral + `0 0 0 3px rgba(255,154,106,.25)` |
| Aviso | 8–10 px | 1 px del estado | — |
| Icono de marca | 50 % 50 % 46 % 46 % (cabeza) | — | `0 0 18px` marca |

Desenfoque del fondo (`backdrop-filter`): 8 px en elementos pequeños, 10 px en tarjetas de lista, 14 px en formularios.

## 5. Movimiento
- **Entrada:** `translateY(14px) → 0` con opacidad, 0,7–0,8 s, curva `cubic-bezier(0.2, 0.7, 0.2, 1)`; los elementos entran escalonados (0,9 s, 1,15 s).
- **Ventana emergente:** `translateY(10px) scale(.98) → 1`, 0,35 s, curva `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Hover:** subir 1–2 px y aclarar, 0,15 s.
- **Cambio de pantalla:** fundido a `--fondo` de 0,7 s.
- **Reducir movimiento:** con `prefers-reduced-motion` no hay entradas animadas ni parpadeo; el indicador de carga gira más despacio. Obligatorio en todo lo nuevo.

## 6. Accesibilidad
- Anillo de foco visible en todo: `2px solid #ffd24a`, desplazamiento 2 px (real).
- Contraste de texto ≥ 4,5:1 (todos los de §2.2 lo cumplen; `--texto-6` es el límite). El texto oscuro sobre el degradado de marca cumple ≥ 7,8.
- Zonas táctiles ≥ 44 px (móvil; ver [movil.md](movil.md)).
- No usar el color como único aviso: los errores llevan texto.

## 7. Marca
- **Nombre:** Avatar 3D (el producto) · dominio **oriontales.com**.
- **Marca gráfica:** una cabeza redondeada con degradado melocotón → rosa y un resplandor (`.home-logo-mark`, 22 px), seguida del nombre en 18 px, peso 700, tracking +0,04 em.
- **Voz:** cercana y directa, de «tú»; frases cortas («Tus avatares», «Tus historias»). Las tarjetas de la página de inicio ya siguen este patrón: «Tu/Tus + sustantivo».

## 8. Componentes (patrón común)
| Componente | Descripción |
|---|---|
| Botón principal | píldora con degradado de marca, texto oscuro, sombra de luz |
| Botón secundario | píldora de cristal con borde claro |
| Botón fantasma | sin fondo, `--texto-3`, aclara al pasar |
| Tarjeta de cristal | fondo `--cristal`, radio 14–18, desenfoque; al seleccionarla, borde coral con halo |
| Conmutador en píldora | contenedor de cristal; activo = blanco con texto oscuro (idiomas) o degradado (acciones) |
| Insignia | píldora `--aviso-pildora`, mayúsculas 10 px, texto oscuro |
| Campo | `--campo`, borde claro; foco coral |
| Separador con texto | línea de 1 px a cada lado («o») |
| Aviso | del color del estado (§2.4) con texto |

## 9. Migración de la aplicación
**Hecho (2026-12-12):** `src/tokens.css` con todas las variables (nombres en español, más los alias antiguos `--bg`, `--panel`, `--line`, `--text`, `--muted`, `--accent`, que ahora apuntan a los nuevos valores); `styles.css` usa los tokens: paneles `#0c101c`, barras de iconos `#090d17`, chips en píldora con el degradado de marca al activarse, campos con foco coral, botones flotantes de cristal con desenfoque, anillo de foco amarillo global, estados unificados (errores, avisos, éxito), clase `.base-btn.primary`. Verificado con capturas a 1400×820 (rostro, objetos, entorno, ajustes) sin errores de consola. **Pendiente:** la página de inicio debe leer los tokens (hoy los repite a mano); revisar el resto de pestañas y el móvil.

Plan original:
Hoy la aplicación usa `--bg #12151c`, `--panel #1a1e28`, `--line #2b3140`, `--accent #6aa8ff` y unos 94 hexadecimales sueltos; la página de inicio no usa variables. Para unificarlas:
1. **Un archivo de tokens** (`src/tokens.css` con las variables de §2) cargado por la página de inicio y por la aplicación; la página de inicio deja de tener colores sueltos.
2. **Aplicación**: paneles de cristal sobre el lienzo (cuidado en móvil, el desenfoque cuesta rendimiento: alternativa opaca `#0c101c` en dispositivos lentos); acento coral en lugar del azul; el azul pasa a información.
3. **Estados**: usar siempre los de §2.4 (hoy hay varios rojos distintos).
4. **Gris apagado**: unificar `#9aa3b2`, `#9aa4b8` y `#8d95a8` en `--texto-3`.
5. **Páginas ya con otro estilo**: Ajustes, confirmación de correo y la aplicación de administración (`admin/`, que puede conservar un estilo sobrio de herramienta).
6. **Móvil**: la hoja inferior de paneles usa `--cristal` (ver [movil.md](movil.md)).

## 10. Preguntas abiertas
- ~~¿La aplicación tan cálida como el escaparate?~~ **Decidido (2026-12-12): la aplicación usa la misma identidad que el escaparate.** Más adelante la apariencia será **configurable** (temas o variables elegibles por el usuario); por eso los colores van en tokens (§9.1) y no escritos a mano.
- ¿Fuente propia para titulares? (propuesta: no por ahora).
- ¿Modo claro? (propuesta: no; el 3D y el tono de la marca son nocturnos).
- ¿Logotipo definitivo (hoy solo la cabeza con degradado)?
