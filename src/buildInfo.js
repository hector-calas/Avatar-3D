// Datos de la compilación que inyecta vite.config.js (`__BUILD__`): { version, commit, dirty, date }.
// `dirty` = había cambios sin commitear al compilar, así que el commit no describe el código exacto. Sin compilar con Vite (pruebas), valores vacíos.
export const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : { version: '?', commit: 'desconocido', dirty: false, date: '' }
export const buildLabel = (b = BUILD) => `${b.commit}${b.dirty ? '+' : ''}`
