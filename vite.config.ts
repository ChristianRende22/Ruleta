import postcssCascadeLayers from '@csstools/postcss-cascade-layers'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Tailwind v4 se integra como plugin de Vite (no necesita tailwind.config.js).
// Tailwind v4 mete todo en @layer; los navegadores viejos (Smart TV, tablets,
// Chrome < 99, Safari < 15.4) ignoran esos bloques y la página sale sin estilos.
// postcss-cascade-layers los aplana conservando el mismo orden de prioridad.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  css: {
    postcss: { plugins: [postcssCascadeLayers()] },
  },
})
