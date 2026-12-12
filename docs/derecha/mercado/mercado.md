# Spec — Pestaña Mercado

> **Estado: hecho (2026-12-12, etapa M1).** Pestaña `market` de la barra derecha (grupo «Mercado»). El diseño completo (modelos, ejemplares, composiciones, etapas) está en [../../transversal/mercado.md](../../transversal/mercado.md); esto es solo la interfaz.

**Criterio de aceptación:** un jugador con la cuenta confirmada ve el catálogo del servidor por tipos, obtiene un modelo con un clic, y lo encuentra en «Mi colección» de la pestaña que lo usa; otro jugador no lo ve en la suya. Lo que crea lo guarda en su cuenta (no hay archivos) y también lo ve ahí.

## 1. Qué hay

| Pieza | Dónde |
|---|---|
| Pestaña **Mercado** (grupo propio en la barra derecha, icono de tienda) | `panels/MarketTab.jsx` |
| Cliente del servidor (`/api/mercado`, `/api/yo/obtener`, `/api/yo/coleccion`, `/api/yo/modelo/:id/datos`) | `state/market.js` |
| «☁ Mi colección» (sustituye a «☁ Biblioteca» en avatar, ropa, piezas y escenas) | `ui/Library.jsx` (`Collection`) |
| Servidor | `backend/mercado.py`, `backend/catalogo.py`, migración `007_mercado.sql` |

## 2. Interfaz

Una sección por tipo, cerradas al abrir la pestaña; cada una pide su página al servidor al desplegarse:
1. **Avatares**, 2. **Vestuario**, 3. **Piezas**, 4. **Escenas**, 5. **Posturas**, 6. **Secuencias** y 7. **Registros de construcción**: caja de búsqueda por nombre o etiqueta y una tarjeta por modelo. La tarjeta muestra el nombre y, o bien «Obtener», o bien «✓ Lo tienes», o «Agotado» si la tirada limitada se acabó. Al pulsar el nombre se despliega el autor, la edición (`k/N` si es limitada), la descripción y lo que **incluye** (las dependencias de una composición, cada una con «ya lo tienes», «se añade al obtener» o «no disponible: saldrá como marcador»). «Ver más» pide la página siguiente (48 por página).

Al obtener sale un aviso con lo que se imprimió (el modelo y las piezas que necesitaba) y, si alguna estaba agotada, cuántas faltan. Sin sesión, el catálogo se ve pero «Obtener» está desactivado; sin el correo confirmado el servidor responde 403.

**Mi colección** (`ui/Library.jsx`) es lo único que queda para abrir cosas: Avatares (añadir como avatar nuevo), Archivo (avatar, postura, secuencia —también «cargar en todos»—, escena, ropa, emoción), Secuencias (añadir postura), Objetos → Piezas y Registro de construcción, Guion. Lista los ejemplares del jugador de ese tipo —lo obtenido y lo que guardó él— y elegir uno trae su contenido del servidor y lo entrega al lector de siempre. Lo propio lleva una ✕ para borrarlo. Se refresca sola.

**Guardar:** cada «↓ Guardar» es ahora **«☁ Guardar en mi cuenta»** (`saveToAccount`): con el mismo nombre sustituye lo anterior, y un aviso arriba del lienzo dice «Guardado «X» en tu cuenta.» o el motivo del fallo. Sin sesión o sin correo confirmado no se guarda. Las escenas propias siguen en Entorno → «Mis mundos». No hay ningún selector de archivos en la aplicación.

## 3. Límites
- **No hay marcadores en la escena todavía:** ninguna escena o pieza nombra aún sus dependencias con `{"modelo": "PIE-…"}`; la apertura con cajas grises cuando falta algo llega con M2.
- Sin miniaturas ni precio (M4).
