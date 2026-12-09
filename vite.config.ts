import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Tailwind v4 se integra como plugin de Vite (no necesita tailwind.config.js)
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
