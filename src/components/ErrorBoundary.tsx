import { Component, type ReactNode } from 'react'
import { Button } from './ui/Button'

// Si una pantalla falla (o quedó una versión vieja abierta después de publicar
// una nueva), muestra cómo seguir en vez de dejar la pantalla en blanco.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="max-w-xs text-soft">Algo no cargó bien. Tu información está a salvo.</p>
        <Button onClick={() => window.location.reload()}>Volver a cargar</Button>
      </main>
    )
  }
}
