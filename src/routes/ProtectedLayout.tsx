import { Suspense, useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AppLayout } from '../components/AppLayout'
import { SplashScreen } from '../components/SplashScreen'
import { MovementFormProvider } from '../features/movements/MovementFormProvider'
import { useAuth } from '../lib/auth/useAuth'

// Ruta padre de toda la app con sesión: revisa que haya sesión y pone el menú.
export function ProtectedLayout() {
  const { session, loading } = useAuth()
  const { pathname } = useLocation()

  // Cada pantalla empieza desde arriba, no donde se quedó la anterior.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (loading) return <SplashScreen />
  if (!session) return <Navigate to="/login" replace />

  return (
    <MovementFormProvider>
      <AppLayout>
        {/* Suspense propio: al cambiar de pantalla, el menú no desaparece. */}
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </AppLayout>
    </MovementFormProvider>
  )
}
