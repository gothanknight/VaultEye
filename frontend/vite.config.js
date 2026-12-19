import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      // Any request from React starting with /api gets forwarded to FastAPI.
      // The browser only sees http://localhost:517x/api/... — same origin.
      // FastAPI receives it as http://127.0.0.1:8000/... — no CORS involved.
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
