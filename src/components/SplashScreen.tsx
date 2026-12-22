import { Logo } from './Logo'

export function SplashScreen() {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center text-line-strong">
      <Logo size={48} animated />
      <span className="sr-only">Cargando…</span>
    </div>
  )
}
