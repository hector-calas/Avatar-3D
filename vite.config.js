import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`            -> dist/ normal
// `SINGLE=1 npm run build`   -> un único index.html autocontenido
export default defineConfig({
  base: './',
  plugins: [react(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  // en desarrollo, /api va al servidor de inventarios (backend/servidor.py, puerto 8000); en el VPS lo hace nginx
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
})
