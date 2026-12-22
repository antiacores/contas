import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function EmptyState({ icon: Icon, message, action }: { icon: LucideIcon; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-sunken text-muted">
        <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="max-w-xs text-[15px] text-soft">{message}</p>
      {action}
    </div>
  )
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-card bg-sunken p-4 text-center text-sm text-error-ink">
      {message}
    </p>
  )
}

export function MissingRatesNote({ currencies }: { currencies: string[] }) {
  if (currencies.length === 0) return null
  return (
    <p className="rounded-card bg-sunken px-4 py-3 text-sm text-soft">
      Los totales no incluyen {currencies.join(' ni ')}: no pudimos consultar el tipo de cambio.
    </p>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-card bg-line/60 motion-safe:animate-pulse ${className}`} />
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Cargando…</span>
      <Skeleton className={rows > 3 ? 'h-72' : 'h-44'} />
    </div>
  )
}
