# Spec — Ajustes (pestaña **Ajustes**, grupo Ajustes, barra izquierda)

> **Estado: hecho (2026-12-12): Cuenta y Acerca de.** Pestaña `settings` (rueda al final de la barra izquierda) · panel `panels/SettingsTab.jsx` · datos de `session` (`Root.jsx`, `state/account.js`) y de la compilación (`buildInfo.js`, inyectado por `vite.config.js`). Las cuentas están en [cuentas_y_datos.md](../../transversal/cuentas_y_datos.md).

**Criterio de aceptación:** el jugador abre la rueda y ve de un vistazo con qué cuenta está (nombre de usuario, correo electrónico y si lo ha confirmado), qué es la aplicación y qué versión y qué commit tiene, tanto de la interfaz como del servidor.

## 1. Interfaz: secciones de la pestaña

| Sección | Qué hay |
|---|---|
| **Cuenta** | Usuario, correo (con la marca «confirmado» o «sin confirmar»; «sin correo» en cuentas anteriores al correo obligatorio), código de jugador (`J-XXXXXXXX`) y el botón «Salir». En modo administrador no hay cuenta y solo lo dice. Abierta por defecto |
| **Acerca de** | Descripción en dos líneas, versión (`package.json`), commit y fecha de la compilación de la interfaz, y versión del servidor |

## 2. Cómo funciona

- Solo lee la sesión que ya tiene la aplicación (`session.name`, `.email`, `.verified`, `.code`); no pide nada al servidor. Si el correo falta o no está confirmado, remite al aviso de arriba (`ui/EmailBanner.jsx`), que es donde se añade, confirma o reenvía.
- La pestaña sigue disponible aunque la escena no tenga ningún avatar.

- **Versión de la interfaz:** `vite.config.js` ejecuta `git` al compilar y la inyecta como `__BUILD__` (`version`, `commit`, `dirty`, `date`); `buildInfo.js` la expone. El commit sale con un `+` y la marca «con cambios» si el árbol no estaba limpio.
- **Versión del servidor:** la devuelve `/api/salud` (`version`, el archivo `VERSION` que escribe `deploy/preparar.ps1`). Si no coincide con la de la interfaz, se ve a simple vista. Sin servidor (archivo local) lo dice; un servidor anterior a este campo aparece como «versión anterior (sin dato)».

## 3. Límites

Es de solo lectura: no se puede cambiar el nombre, el correo ni la contraseña desde aquí. El commit solo identifica el código exacto si se compiló con el árbol limpio (sin `+`).

## 4. Pendiente

Más secciones de la rueda (llegan con C2–C5 de [cuentas_y_datos.md](../../transversal/cuentas_y_datos.md)): cambiar la contraseña y el correo, exportar los datos, borrar la cuenta e idioma.
