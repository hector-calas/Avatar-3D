import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Datos de la compilación (pestaña Ajustes → Acerca de): versión de package.json, commit corto, fecha y si había cambios sin commitear.
const git = (c) => { try { return execSync('git ' + c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }
const BUILD = {
  version: JSON.parse(readFileSync('./package.json', 'utf8')).version,
  commit: git('rev-parse --short HEAD') || 'desconocido',
  dirty: !!git('status --porcelain'),
  date: new Date().toISOString().slice(0, 16).replace('T', ' '),
}

// `npm run build`            -> dist/ normal
// `SINGLE=1 npm run build`   -> un único index.html autocontenido
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [react(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  // en desarrollo, /api va al servidor de inventarios (backend/servidor.py, puerto 8000); en el VPS lo hace nginx
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
})
