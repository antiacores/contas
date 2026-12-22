import { defineConfig, devices } from '@playwright/test'
import { API_URL } from './e2e/app.ts'

// Recorridos en un navegador de verdad, contra una base de pruebas (ver README).
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'node_modules/.e2e/resultados',
  workers: 1, // todos usan a la misma persona de prueba
  forbidOnly: !!process.env.CI,
  timeout: 20_000,
  use: {
    ...devices['iPhone 13'],
    browserName: 'chromium',
    baseURL: 'http://localhost:5199',
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'npx vite build --outDir node_modules/.e2e/app --emptyOutDir --logLevel warn && npx vite preview --outDir node_modules/.e2e/app --port 5199 --strictPort',
    url: 'http://localhost:5199',
    env: { VITE_SUPABASE_URL: API_URL, VITE_SUPABASE_ANON_KEY: 'pruebas', VITE_LOGO_DEV_TOKEN: '' },
  },
})
