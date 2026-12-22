import type { ReactNode } from 'react'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PageProps {
  title: string
  backTo?: string
  action?: ReactNode
  children: ReactNode
}

export function Page({ title, backTo, action, children }: PageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-10 sm:px-8">
      <header className="flex min-h-20 items-center justify-between gap-3 pt-3 pb-3 md:pt-8">
        <div className="flex min-w-0 items-center gap-1">
          {backTo && (
            <Link
              to={backTo}
              aria-label="Volver"
              className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-button text-soft hover:bg-line/60"
            >
              <ArrowLeft size={20} />
            </Link>
          )}
          <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
        </div>
        {action}
      </header>
      <div className="rise flex flex-col gap-6">{children}</div>
    </div>
  )
}

interface SectionProps {
  title: string
  link?: { to: string; label: string }
  aside?: ReactNode
  children: ReactNode
}

export function Section({ title, link, aside, children }: SectionProps) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex min-h-8 items-center justify-between gap-3 px-1">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {aside}
        {link && (
          <Link to={link.to} className="-mr-1 flex min-h-8 items-center text-sm text-muted hover:text-ink">
            {link.label}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`glass-card rounded-card ${className}`}>{children}</div>
}

// Lista agrupada: una sola tarjeta con filas separadas por una línea fina, en
// vez de una tarjeta por elemento. Cabe más información y se siente más ordenado.
export function ListCard({ children }: { children: ReactNode }) {
  return <ul className="glass-card divide-y divide-line overflow-hidden rounded-card">{children}</ul>
}

interface RowContentProps {
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  value?: ReactNode
  detail?: ReactNode
}

export function RowContent({ leading, title, subtitle, value, detail }: RowContentProps) {
  return (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-medium">{title}</span>
        {subtitle && <span className="truncate text-[13px] text-muted">{subtitle}</span>}
      </span>
      {(value || detail) && (
        <span className="flex shrink-0 flex-col items-end">
          <span className="tabular text-[15px] font-medium">{value}</span>
          {detail && <span className="tabular text-[13px] text-muted">{detail}</span>}
        </span>
      )}
    </>
  )
}

const ROW = 'flex min-h-16 w-full min-w-0 items-center gap-3 px-4 py-3 text-left'

export function RowButton({ onClick, ...content }: RowContentProps & { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${ROW} transition-colors hover:bg-sunken active:bg-sunken`}>
      <RowContent {...content} />
    </button>
  )
}

export function RowLink({ to, ...content }: RowContentProps & { to: string }) {
  return (
    <Link to={to} className={`${ROW} transition-colors hover:bg-sunken active:bg-sunken`}>
      <RowContent {...content} />
    </Link>
  )
}

interface ProgressProps {
  label: string
  value: number // 0 a 1 (puede pasarse)
  tone?: 'neutral' | 'success' | 'warning' | 'error'
}

const TONES = { neutral: 'bg-ink', success: 'bg-success', warning: 'bg-warning', error: 'bg-error' }

export function Progress({ label, value, tone = 'neutral' }: ProgressProps) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-line"
    >
      <div
        className={`animate-grow-x h-full rounded-full transition-[width] duration-500 ${TONES[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
