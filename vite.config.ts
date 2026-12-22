import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Las fechas se prueban en la zona horaria de quien usa la app, no en UTC.
    env: { TZ: 'America/Mexico_City' },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      // Además del código, guarda la fuente para que la app abra igual sin conexión.
      workbox: { globPatterns: ['**/*.{js,css,html}', '**/inter-latin-wght-normal-*.woff2'] },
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
})
