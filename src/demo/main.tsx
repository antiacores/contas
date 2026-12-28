// Entrada de la versión demo (`npm run dev:demo`). La app de verdad entra por
// src/main.tsx y no incluye nada de esta carpeta.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/index.css'
import { DEMO_USER } from './data'
import { DEMO_URL, demoFetch } from './server'

// Seguro: si faltara .env.demo, es mejor no abrir que conectarse a la base real.
if (import.meta.env.VITE_SUPABASE_URL !== DEMO_URL) throw new Error('La demo no puede usar una base real.')

window.fetch = demoFetch

// Una sesión ya iniciada, con el mismo formato y lugar donde la guarda Supabase.
const NEVER = 4_102_444_800 // año 2100
const session = {
  access_token: 'demo',
  refresh_token: 'demo',
  token_type: 'bearer',
  expires_in: NEVER,
  expires_at: NEVER,
  user: DEMO_USER,
}
localStorage.setItem('sb-demo-auth-token', JSON.stringify(session))

// La app se carga hasta aquí porque lee la sesión en cuanto arranca.
const [{ default: App }, { supabase }] = await Promise.all([import('../App'), import('../lib/supabase')])

// Las fotos de comprobantes se quedan en la memoria de la página.
const photos = new Map<string, string>()
const photoStorage = {
  upload: async (path: string, photo: Blob) => {
    photos.set(path, URL.createObjectURL(photo))
    return { data: { path }, error: null }
  },
  createSignedUrl: async (path: string) => ({ data: { signedUrl: photos.get(path) }, error: null }),
  remove: async () => ({ data: [], error: null }),
}
supabase.storage.from = () => photoStorage as unknown as ReturnType<typeof supabase.storage.from>

// Cerrar sesión no lleva a ningún lado en una demo: la vuelve a empezar.
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') window.location.replace(import.meta.env.BASE_URL)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <p className="bg-sunken px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 text-center text-[13px] text-soft">
      <strong className="font-semibold text-ink">Demo con datos ficticios.</strong> Se reinicia al recargar.
    </p>
    <App />
  </StrictMode>,
)
