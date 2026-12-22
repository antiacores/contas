import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { queryClient } from '../queryClient'
import { supabase } from '../supabase'
import { AuthContext } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const lastUserId = useRef<string | undefined>(undefined)

  useEffect(() => {
    function handleSession(next: Session | null) {
      // Si cambia la persona (o cierra sesión), se borran los datos en memoria
      // para que nadie vea ni por un instante la información de otra cuenta.
      const nextUserId = next?.user.id
      if (lastUserId.current && lastUserId.current !== nextUserId) queryClient.clear()
      lastUserId.current = nextUserId
      setSession(next)
      setLoading(false)
    }

    // Sesión actual al cargar la app (por ejemplo, al refrescar la página)
    supabase.auth.getSession().then(({ data }) => handleSession(data.session))

    // Se actualiza en vivo ante login, logout, refresh de token, etc.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => handleSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])

  // Pide al navegador no borrar lo guardado en el dispositivo, donde vive la sesión.
  const isSignedIn = session !== null
  useEffect(() => {
    if (isSignedIn) navigator.storage?.persist?.().catch(() => undefined)
  }, [isSignedIn])

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading }}>{children}</AuthContext.Provider>
  )
}
