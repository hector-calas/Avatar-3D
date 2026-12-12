# Roadmap de escenarios

> **Estado (2026-12-06):** hoy hay **47 escenas** en las subcarpetas de `Escena/` (Interiores 10, Naturaleza 12, Ciudades e historia 11, Deporte y espectáculo 4, Estilizados 4, Vehículos 6), más las bases de `Escena/Construccion/` y 7 sueltas; todas dejan libre el centro. Desde la primera tanda (T0–T4, 2026-12-05, 34 escenas) se añadieron agua (río, lago y costa), vehículos, Egipto, el campamento romano y la escalera en espiral, así que **los recuentos por carpeta de las secciones 3 y 4 son los de la primera tanda y están desactualizados**. La tabla da T5 por hecha, pero las observaciones de §5 siguen listando mejoras pendientes (p. ej. `calle_noche` oscura). Catálogo de escenas listas para usar con los avatares, hechas con los pisos, cielos, salas, luces y objetos de la aplicación (hoy 43 tipos, con fuego, agua animada y vehículos). La nieve sigue fuera.

> **Historias (2026-12-07):** `Escena/Historias/` guarda escenas con guion hechas con `tools/historias/`, fuera de la regla del centro libre: «El viajero y el pozo» (`viajero_en_la_aldea.py`, 30 s) y «Noche de ópera» (`teatro_canta.py`: un teatro con una cantante que canta con `avatar.speak` y un público variado de 24 estatuas —sentados en sillas, de pie y dos niños—, 26 s; se graba con `tools/grabar_toma.py`).

## 1. Reglas de todos los escenarios

1. **Espacio central libre.** Los avatares aparecen en el centro (origen) y un círculo de 6 avatares ocupa unos 8 de radio. **Ningún objeto puede quedar a menos de 9 del origen**, salvo los marcados a propósito (`centro_ok`): una tarima, un ring o una pasarela donde los avatares van *encima*. El piso del centro es llano y despejado. `lib.py` lo comprueba al generar.
2. **Dónde viven.** Todas en `Escena/<carpeta>/<nombre>.json`, agrupadas en subcarpetas por tipo (ver §3).
3. **Sin avatares dentro.** La escena no trae `avatars`: al cargarla se **conservan los avatares que ya estén puestos**. Tampoco trae guion (una escena sin guion deja el guion vacío).
4. **Cámaras.** Todas llevan al menos estos encuadres: **Avatares** (el plano para ver a los personajes en el centro), **General**, **Esquina** y **Contrapicado**, más los propios de la escena, y un recorrido que los enlaza.
5. **Tope de 100 objetos** por escena (la aplicación descarta los que sobren) y todo dentro de ±60.
6. **Luz y cielo coherentes**: cada escena elige su punto de partida de luz según su cielo o sala.
7. **Sin sorpresas de rango:** la generación avisa si un parámetro se sale de su rango, que la aplicación recortaría en silencio.

## 2. Cómo se generan

Cada escena es un módulo en `tools/escenarios/escenas/<nombre>.py` con una función `crear()`.

```
node tools/escenarios/exportar_catalogos.mjs        # catálogos de la aplicación → catalogos.json (si cambian)
python tools/escenarios/construir.py                # todas (o: construir.py bosque ring_combate)
python tools/escenarios/vista_previa.py Interiores  # hoja de contactos de una carpeta (requiere la aplicación compilada)
```

`lib.py` ofrece `Escena` (piso, cielo, sala, degradado, luz, objetos y cámaras), `fila`, `anillo`, `disperso` (reparto aleatorio por coronas sin solapar y dejando libre el sector por donde mira la cámara de «Avatares»), `casa`, `meseta` y `mirar`, y valida rangos, el tope de objetos y el centro libre.

**Nada fuera del piso (2026-12-12).** Un objeto con el centro fuera del piso cae al vacío por la gravedad de los objetos. `lib.ajustar_al_piso` (se aplica sola en `Escena.a_dict()`; para escenas hechas a mano, un script igual sobre el `.json`) lo evita: agranda el piso lo justo (máximo 40, el tope de la aplicación) y, si aun así algo queda fuera, comprime solo la corona exterior (desde el 75 % del radio útil), conservando el orden y los apilados. En un piso pequeño (radio ≤ 16, la plataforma del espacio) lo de fuera se marca «Fijo»: flota a propósito. Arreglados así: egipto, parque_europeo, montana_valle, desierto, templo_budista, autocine, persecucion_noche, pista_aterrizaje, puerto_deportivo (y `puerto_deportivo1`), ribera_lago, templo_japones, plaza_skatepark, jardin_zen, grecia y grecia1, construccion_base_1 y plataforma_espacio. `comprobar.py` avisa de lo que quede fuera. Efecto secundario: los fondos lejanos (montañas, pirámides, edificios) quedan más cerca.

Para una escena ya escrita (a mano o de otra herramienta): `python tools/escenarios/comprobar.py Escena/<carpeta>/<archivo>.json [--arreglar]` mide el centro libre con la huella real de cada objeto y, con `--arreglar`, aleja a los infractores (hay que revisar a mano lo que va apilado, como un busto sobre su pedestal).

## 3. Catálogo

**Calidad:** ★ se ve bien · ◐ aproximado (limitado por las piezas disponibles).

### Ya hechas
| Escenario | Archivo | |
|---|---|---|
| Dojo japonés con makiwaras y sacos | `Escena/escena4.json` (sin carpeta, con avatares tuyos) | ★ |
| Antigua Grecia | `Escena/Ciudades_e_Historia/grecia.json` | ★ |
| Parque europeo | `Escena/Ciudades_e_Historia/parque_europeo.json` | ★ |

### `Interiores/` (10)
| Escenario | Piezas clave | | Estado |
|---|---|---|---|
| `gimnasio_boxeo` | Sala blanca, sacos colgados, bancos, estanterías, cajones | ★ | **hecha** |
| `salon_casa` | Sofá, mesa baja, butacas, lámparas, televisor, estantería | ★ | **hecha** |
| `dormitorio` | Cama, escritorio con ordenador, estantería, lámparas | ★ | **hecha** |
| `oficina` | Mesas con ordenadores y sillas, estanterías, pantallas | ★ | **hecha** |
| `biblioteca` | Estanterías en tres paredes, mesas de lectura, lámparas | ★ | **hecha** |
| `taberna` | Cabaña de madera, mesas largas con bancos, barriles, estantería | ★ | **hecha** |
| `loft_industrial` | Ladrillo, columnas, sofá, altillo con escalera | ★ | **hecha** |
| `plato_tv` | Estudio oscuro, mesa de presentador, pantallas, estrado | ★ | **hecha** |
| `laboratorio` | Sala blanca, mesas con ordenadores, pantallas, estanterías | ◐ | **hecha** |
| `galeria_arte` | Sala blanca, pedestales con esculturas de bloques, «cuadros» en las paredes | ◐ | **hecha** |

### `Naturaleza/` (8)
| Escenario | Piezas clave | | Estado |
|---|---|---|---|
| `bosque` | Cielo Bosque (amanecer), pinos y árboles, troncos, rocas, setos | ★ | **hecha** |
| `pradera` | Colinas, césped, flores, arbustos, conejos, caballo | ★ | **hecha** |
| `montana_valle` | Montañas, tierra, grandes rocas, pinos, una cabaña | ★ | **hecha** |
| `granja` | Colinas, vallas, establo, pacas, caballo, perro, gato | ★ | **hecha** |
| `jardin_zen` | Arena, rocas, cerezos de copa rosa, caminos de losas, faroles | ★ | **hecha** |
| `campamento_noche` | Cielo de noche con estrellas, tiendas, troncos, círculo de piedras | ◐ | **hecha** |
| `desierto` | Arena, mesetas de roca, atardecer | ◐ | **hecha** |
| `selva` | Muchos árboles de copa oscura, flores vivas, aves | ◐ | **hecha** |

### `Ciudades_e_Historia/` (9, de ellas 2 hechas)
| Escenario | Piezas clave | | Estado |
|---|---|---|---|
| `grecia` | Templo, montañas, cipreses, olivos, ruinas | ★ | **hecha** |
| `parque_europeo` | Alameda, fuente, bancos, farolas, templete | ★ | **hecha** |
| `foro_romano` | Columnatas, escalinata de una basílica, estatuas, ruinas | ★ | **hecha** |
| `aldea_medieval` | Casas de bloque con tejado, puestos de mercado, pozo, vallas | ◐ | **hecha** |
| `patio_castillo` | Muros con puerta, torres, escaleras, pozo | ◐ | **hecha** |
| `calle_noche` | Ciudad (noche), edificios altos, farolas, bancos | ◐ | **hecha** |
| `plaza_skatepark` | Hormigón, rampas, escaleras, cajones, barandillas | ★ | **hecha** |
| `anden_estacion` | Andén, cubierta sobre columnas, bancos, farolas | ◐ | **hecha** |
| `templo_japones` | Torii, templo de columnas rojas, faroles, cerezos | ◐ | **hecha** |

### `Deporte_y_Espectaculo/` (4)
| Escenario | Piezas clave | | Estado |
|---|---|---|---|
| `ring_combate` | Ring central (los avatares van encima), cuerdas, gradas, focos | ◐ | **hecha** |
| `pasarela_moda` | Pasarela central, filas de asientos, fondo oscuro | ★ | **hecha** |
| `concierto` | Escenario central, pantallas, altavoces, columnas, fondo de color | ◐ | **hecha** |
| `pista_deportiva` | Pista de madera con el contorno marcado, bancos, marcador | ◐ | **hecha** |

### `Estilizados/` (3)
| Escenario | Piezas clave | | Estado |
|---|---|---|---|
| `estudio_rejilla` | Piso de rejilla, fondo degradado, pilares de color | ★ | **hecha** |
| `estudio_fotografico` | Fondo y piso lisos, focos, reflectores | ★ | **hecha** |
| `plataforma_espacio` | Cielo de noche con estrellas, disco flotante, rocas y planeta | ◐ | **hecha** |

## 4. Orden de desarrollo y resultado

| Tanda | Contenido | Estado |
|---|---|---|
| T0 | Herramientas: `lib.py`, `construir.py`, `vista_previa.py`, catálogos | **hecha** |
| T1 | Interiores (10) | **hecha** |
| T2 | Naturaleza (8) | **hecha** |
| T3 | Ciudades e historia (7) | **hecha** |
| T4 | Deporte y espectáculo (4) y estilizados (3) | **hecha** |
| T5 | Revisión de conjunto: un recorrido con todas, ajustes de cámara y luz | **hecha** |

## 5. Lista de comprobación por escena

- [ ] Se carga sin errores y los objetos caben (≤ 100, ningún parámetro recortado).
- [ ] El centro (radio 9) está libre; el avatar por defecto se ve entero en el plano **Avatares**.
- [ ] Ninguna cámara queda dentro de un objeto (árboles, columnas, farolas).
- [ ] Nada flota (alturas máximas respetadas) ni atraviesa el suelo.
- [ ] La luz y el cielo hacen que la escena se lea (no demasiado oscura ni plana).
- [ ] Tiene su sitio en el roadmap y su estado actualizado.

### Observaciones de la revisión (T0–T4)

- Las 34 escenas se cargan sin errores, con 100 objetos como máximo (la que más, el parque europeo con 98) y con el centro (radio 9) libre.
- Todas llevan las cámaras *Avatares*, *General*, *Esquina* y *Contrapicado* más una propia, y un recorrido.
- Las escenas de exterior reparten la vegetación dejando despejado el sector por donde mira la cámara de *Avatares*, y sus planos generales quedan fuera del bosque; en la selva caben menos árboles de los pedidos (22 de 32) por su tamaño.
- Mejorables en T5: `calle_noche` aún es oscura en el suelo (las farolas iluminan poco; subir `emitInt` o `power`); `campamento_noche` ya tiene hoguera encendida; `plaza_skatepark` y `patio_castillo` quedan algo vacías; el ring tiene solo tres lados de cuerdas, a propósito, para no tapar a los avatares; las mesetas y los riscos son cajas apiladas.
- Los interiores usan paredes de 30 de alto y no llevan techo: con techo, los planos generales mostraban una franja negra encima de las paredes.

## 6. Límites conocidos

Sin nieve, lluvia o niebla (los vehículos ya existen como objetos estáticos) (el agua existe: objeto Agua, escenas río, lago y costa) (el fuego ya existe: hoguera, antorcha y brasero). Los edificios son cajas con tejados inclinados, sin ventanas. Los árboles son masas redondas. Las salas no tienen ventanas ni puertas reales. Los caminos son losas rectas de 0,2 de altura (el avatar sube y baja un escalón al pisarlas). Las lámparas, el fuego y las pantallas iluminan, pero solo ocho a la vez.

**Añadidas tras T4 (2026-12-05):** `rio_puente`, `ribera_lago`, `costa_playa` (agua) y `egipto` (pirámides escalonadas de bloques, avenida de columnas de 22 de alto, pilono, obeliscos, esfinge, colosos, Nilo con faluchos). Las cámaras de una escena pueden estar hasta 100 de su objetivo (antes el lienzo las limitaba a 45, así que los planos lejanos salían más cerca de lo guardado). `vista_previa.py` admite `--espera`.

**Carpeta `Vehiculos/` (2026-12-05):** `gasolinera_noche`, `pista_aterrizaje`, `puerto_deportivo`, `persecucion_noche` (calle con coches, moto, camión y autobús; cámaras *Desde el capó* y *Detrás*) y `autocine` (pantalla de 40 de ancho con brillo propio y tres filas de coches). Límite conocido: en estas escenas los faros solo brillan, no iluminan (el tope son 8 luces).

- Añadida `Naturaleza/templo_budista` (91 objetos): sala principal con tejado a dos aguas, pagoda de tres pisos, estupa dorada, Buda sentado sobre flor de loto, dos estanques con fuente de pisos (agua animada), estanque de lotos con tortuga, camino con faroles, incienso, cerezos, pinos, bambú, rocas y arbustos. Cámaras extra: *Las fuentes*, *El templo*, *El estanque*. Límite: la fuente es de piedra con agua quieta (sin chorro) y el Buda es de bloques.
- Añadida `Ciudades_e_Historia/campamento_romano` (94 objetos): castra de empalizada rectangular (x de −30 a 30, y de −26 a 30) con seis torres de tejado rojo, puerta pretoria al frente (con dintel y antorchas) y decumana al fondo, pretorio del comandante sobre entarimado con tres estandartes y dos braseros, el águila en el eje, doce tiendas de cumbrera (dos cuñas) en bandas a los lados, tres fogatas, dos caballos en su valla, almacén de cajas y barriles y dos postes de entrenamiento; pinos y rocas fuera de la empalizada. El campo de desfile del centro es el espacio libre de los avatares. Cuatro encuadres además de los comunes (*La puerta*, *El pretorio*, *Torre*, *Cenital*). Límites: las tiendas son cuñas sin interior, las paredes de la empalizada son lisas (sin estacas) y no hay foso ni terraplén. Trae también `Registros/campamento_romano.json` (94 pasos en seis etapas, 31 s): su construcción reproducible. Todas las escenas tienen ya su registro en `Registros/` (spec en `docs/derecha/mundo/objetos.md`).
- Añadida `Estilizados/escalera_espiral` (51 objetos): escalera en espiral rectangular de dos vueltas completas, de 0 a 30 de altura (el máximo de `lift`), alrededor del centro libre (rectángulo de 30 × 24 por el eje, escalera de 4 de ancho). Ocho tramos (uno por lado, sentido antihorario visto desde arriba; 12 peldaños de 0,3125 cada uno, 3,75 por tramo) unidos por ocho descansillos en las esquinas, cuatro columnas dobles de suelo a cumbre, braseros en los descansillos, una cumbre de 8 × 8 con vallas y antorcha, pinos y rocas fuera. Cámaras extra: *La cumbre*, *Desde abajo*, *Cenital*, *La torre*. Registro en `Registros/escalera_espiral.json` con etapas (columnas, primera vuelta, segunda vuelta, cumbre). Límites: los tramos son losas de peldaños que flotan (los peldaños nacen de su altura base; no hay macizo bajo ellos), sin barandillas salvo en la cumbre, y el ancho de cada tramo (4) cubre sin holgura el lado del rectángulo.
