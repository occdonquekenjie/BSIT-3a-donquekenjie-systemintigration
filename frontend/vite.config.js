import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Forward /api requests to this project's PHP API inside XAMPP htdocs.
const repoFolder = path.basename(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))

export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: p => `/${repoFolder}${p}`,
      },
    },
  },
})
