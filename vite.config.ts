import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// La demo es la misma app con otra entrada: src/demo/main.tsx.
const demoEntry: Plugin = {
  name: 'demo',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace('/src/main.tsx', '/src/demo/main.tsx').replace('<title>Contas', '<title>Contas · demo'),
  },
}

export default defineConfig(({ mode }) => ({
  test: {
    include: ['src/**/*.test.ts'], // los recorridos de e2e/ corren aparte, con Playwright
    // Las fechas se prueban en la zona horaria de quien usa la app, no en UTC.
    env: { TZ: 'America/Mexico_City' },
  },
  plugins: [
    react(),
    tailwindcss(),
    mode === 'demo' && demoEntry,
    VitePWA({
      disable: mode === 'demo', // la demo no se instala ni guarda copias en el dispositivo
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      // Además del código, guarda la fuente para que la app abra igual sin conexión.
      // Lo que crea PDF y Excel queda fuera: pesa más que toda la app y se usa poco,
      // así que se descarga hasta que se necesita.
      workbox: {
        globPatterns: ['**/*.{js,css,html}', '**/inter-latin-wght-normal-*.woff2'],
        globIgnores: ['**/{pdf,excel,html2canvas,purify.es,index.es}-*.js'],
      },
      manifest: {
        name: 'Contas',
        short_name: 'Contas',
        description: 'Tus finanzas, en orden.',
        theme_color: '#FAF8F4',
        background_color: '#FAF8F4',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}))
