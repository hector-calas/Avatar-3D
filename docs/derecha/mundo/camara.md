# Spec — Cámara: encuadres y recorrido

> **Estado: hecho (2026-12-05).** Desarrolla la fase **E5** de [entorno.md](entorno.md) (§3.5). Pensada para componer planos y filmar coreografías a mano (*machinima*).

**Criterio de aceptación:** el usuario guarda varios encuadres, los recupera con un movimiento suave, encadena unos cuantos en un recorrido y lo lanza a la vez que las secuencias de los avatares; todo se guarda y se carga con el archivo de escena.

## 1. Qué hay

| Pieza | Dónde |
|---|---|
| Pestaña **Cámara** (al nivel de Escena, Objetos y Avatares) | `panels/CameraTab.jsx` |
| Datos, conversión de coordenadas y validación | `cameras.js` |
| La cámara del lienzo para quien está fuera (`get`, `set`, `flyTo`, `setFov`, `stop`) | `CameraRig` en `Stage.jsx`, a través de `rigRef` |
| Reproducción del recorrido | `state/useCameraTrack.js` |
| `camera` dentro del archivo de escena | `state/sceneFile.js` |

La cámara sigue siendo libre con el ratón (órbita, zoom, desplazamiento); los encuadres son puntos a los que volver.

## 2. Modelo de datos

```jsonc
"camera": {
  "shots": [ { "id": "c1", "name": "General", "pos": [0, -32, 10], "target": [0, 0, 3], "fov": 44 } ],
  "track": [ { "shot": "c1", "move": 1500, "hold": 3000 } ],
  "loop": false,
  "move": 1200            // ms del movimiento al elegir un encuadre
}
```

- **Coordenadas del escenario** (X derecha, Y hacia dentro, Z arriba, como los objetos): `pos` es la posición de la cámara y `target` el punto al que mira. El código usa Y arriba, y `toWorld` / `toStage` convierten (X → x, Y → −z, Z → y).
- **Encuadre (`shots`):** `id` (`c1`, `c2`…), `name` (hasta 40 caracteres), `pos`, `target` y `fov` (campo de visión vertical, 10°–100°). Hasta 24.
- **Recorrido (`track`):** lista de planos `{ shot, move, hold }`: la cámara vuela al encuadre en `move` ms y se queda `hold` ms (0–60 000). Hasta 48.
- **Validación** (`sanitizeCamera`, como el resto de la escena): coordenadas acotadas a ±300, `fov` recortado, nombres vacíos sustituidos, identificadores repetidos o ajenos renombrados, y un plano del recorrido que apunta a un encuadre inexistente se **descarta**. Una escena sin `camera` carga **sin encuadres** (sustituye a los actuales).

## 3. Interfaz (pestaña Cámara)

1. **Encuadres:** chips de los encuadres, «+ Guardar la vista actual», y para el seleccionado: nombre, «⟳ Actualizar con la vista actual» y «Borrar» (que también quita sus planos del recorrido). Elegir un encuadre lleva la cámara con un movimiento suave (`ease` de arranque y llegada suaves) cuya duración se fija ahí mismo.
2. **Cámara:** deslizador del campo de visión en vivo y las cuatro vistas de fábrica (Cara, Busto, Completo, Escenario).
3. **Recorrido:** filas de «encuadre · llegada · espera» con ↑ ↓ ✕, «+ Añadir plano», «Vaciar», bucle y «▶ Reproducir cámara». El plano que suena se resalta.
4. **Escena completa:** «▶ Reproducir escena» lanza a la vez la secuencia de cada avatar (`playAll`) y el recorrido de la cámara; «⏹ Parar todo» los para.

## 4. Límites

- Las secuencias de los avatares y el recorrido de la cámara **empiezan a la vez, pero no están sincronizados**: cada uno lleva su temporizador. Una toma exacta (cortes en un fotograma concreto, cámara que sigue a un avatar) pide una **línea de tiempo común**, que no existe todavía.
- La cámara **no sigue a un avatar**: va a puntos fijos. Si el avatar se mueve (posiciones en la secuencia), el encuadre no lo acompaña.
- El movimiento entre planos es **recto** (posición, objetivo y campo de visión se interpolan linealmente con suavizado): no hay trayectorias curvas, travelling ni seguimiento.
- Si el usuario mueve la cámara con el ratón mientras vuela, pelea con el movimiento.
- Los encuadres guardan la cámara en coordenadas del mundo: si se cambia el tamaño del piso o la escena, siguen apuntando a donde apuntaban.
- No hay **grabación a vídeo dentro de la aplicación**: se graba fuera, con `tools/grabar_toma.py` (reloj falso, fotograma a fotograma; ver [guion.md](../produccion/guion.md) §5), o con otra herramienta de captura.
- Las vistas de fábrica dependen de la altura del avatar y se reajustan con el suelo; los encuadres guardados, no.

## 5. Decisiones

- Los encuadres y el recorrido van **en el archivo de escena**, no en uno aparte: son parte de la toma.
- Coordenadas del **escenario** en el archivo (Z arriba), como los objetos; el código convierte.
- Los planos del recorrido apuntan a encuadres por `id`, de modo que actualizar un encuadre actualiza todos los planos que lo usan.
- La cámara es una pestaña propia al nivel de Escena, Objetos y Avatares, como se decidió con los objetos.
