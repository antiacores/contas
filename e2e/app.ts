import { createHmac } from 'node:crypto'
import { test as base, expect, type Page } from '@playwright/test'

// La app se prueba contra PostgREST, el mismo servicio con el que Supabase expone la
// base, así que valen las migraciones y los permisos de verdad. Solo se simulan el
// inicio de sesión y el tipo de cambio.
export const API_URL = 'http://localhost:5545'
export const JWT_SECRET = 'solo-para-pruebas-solo-para-pruebas'

// Hoy, para todas las pruebas. Así no dependen del día en que corren.
const NOW = '2026-12-21T12:00:00-06:00'
const FAR_FUTURE = 4_102_444_800 // año 2100

export const ANA = '00000000-0000-0000-0000-000000000001'
export const BETO = '00000000-0000-0000-0000-000000000002'

function tokenFor(userId: string): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const payload = { role: 'authenticated', sub: userId, exp: FAR_FUTURE }
  const content = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}`
  return `${content}.${createHmac('sha256', JWT_SECRET).update(content).digest('base64url')}`
}

async function api(userId: string, method: string, path: string, body?: object): Promise<{ id: string }[]> {
  const response = await fetch(`${API_URL}/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${tokenFor(userId)}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
    },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${path}: ${await response.text()}`)
  return (await response.json()) as { id: string }[]
}

// Guarda una fila de prueba y devuelve su id.
export async function insert(table: string, row: object, userId = ANA): Promise<string> {
  const [saved] = await api(userId, 'POST', table, { user_id: userId, ...row })
  return saved.id
}

// Al borrarlas se borra también lo que depende de ellas: movimientos, pagos y presupuestos.
const TABLES = ['debts', 'subscriptions', 'goals', 'categories', 'accounts', 'wallet_payments']

export async function signIn(page: Page, userId = ANA) {
  const user = { id: userId, aud: 'authenticated', email: 'prueba@example.com', user_metadata: {}, app_metadata: {} }
  const session = {
    access_token: tokenFor(userId),
    refresh_token: 'pruebas',
    token_type: 'bearer',
    expires_in: FAR_FUTURE,
    expires_at: FAR_FUTURE,
    user,
  }
  await page.addInitScript(
    `localStorage.setItem('sb-localhost-auth-token', ${JSON.stringify(JSON.stringify(session))})`,
  )
}

// Prepara una pantalla: reloj fijo y nada de internet, salvo la base de pruebas.
export async function prepare(page: Page) {
  await page.clock.setFixedTime(NOW)
  await page.route(/^https:/, (route) => route.abort())
  await page.route('https://api.frankfurter.dev/**', (route) =>
    route.fulfill({ json: { rate: route.request().url().endsWith('/MXN/USD') ? 0.05 : 20 } }),
  )
  await page.route(`${API_URL}/rest/v1/**`, (route) =>
    route.continue({ url: route.request().url().replace('/rest/v1', '') }),
  )
}

export const test = base.extend({
  page: async ({ page }, runTest) => {
    for (const userId of [ANA, BETO]) {
      for (const table of TABLES) await api(userId, 'DELETE', `${table}?id=not.is.null`)
      await api(userId, 'DELETE', 'wallet_access?user_id=not.is.null')
      // Los ajustes no se pueden borrar; se dejan los colores de siempre.
      await api(userId, 'PATCH', 'user_settings?user_id=not.is.null', {
        background_color: null,
        text_color: null,
        accent_color: null,
      })
    }
    await prepare(page)
    await runTest(page)
  },
})

export { expect }
