import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useMovementForm } from '../features/movements/movementForm'
import { useAuth } from '../lib/auth/useAuth'
import { Avatar } from './Avatar'
import { BottomNav } from './BottomNav'
import { Logo } from './Logo'
import { isActive, SIDEBAR_GROUPS } from './navItems'
import { Button } from './ui/Button'

function sidebarLinkClass(active: boolean): string {
  return `flex min-h-10 items-center gap-3 rounded-input px-3 text-sm font-medium transition duration-200 ease-spring active:scale-97 ${
    active ? 'glass-lens text-ink' : 'text-soft hover:bg-line/50 hover:text-ink'
  }`
}

function Sidebar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const openMovementForm = useMovementForm()
  const name = user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? user?.email

  return (
    <aside className="glass-card sticky top-3 my-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-60 rounded-modal shrink-0 flex-col gap-6 overflow-y-auto p-4 md:flex">
      <Link to="/" className="flex items-center gap-2.5 px-2 pt-2 text-lg font-semibold tracking-tight">
        <Logo />
        Contas
      </Link>
      <Button size="sm" onClick={() => openMovementForm()}>
        <Plus size={18} />
        Nuevo movimiento
      </Button>
      <nav aria-label="Principal" className="flex flex-col gap-5">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group[0].to} className="flex flex-col gap-0.5">
            {group.map((item) => {
              const active = isActive(pathname, item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={sidebarLinkClass(active)}
                >
                  <item.icon size={18} strokeWidth={1.75} aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
      <Link
        to="/configuracion"
        aria-label="Configuración"
        className={`mt-auto ${sidebarLinkClass(isActive(pathname, '/configuracion'))}`}
      >
        <Avatar size={28} />
        <span className="truncate">{name}</span>
      </Link>
    </aside>
  )
}

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="min-w-0 flex-1 pt-[env(safe-area-inset-top)] pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
