import { Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useMovementForm } from '../features/movements/movementForm'
import { isActive, TAB_ITEMS, type NavItem } from './navItems'

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  return (
    <Link
      to={item.to}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
        active ? 'text-ink' : 'text-muted'
      }`}
    >
      <Icon size={22} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
      {item.label}
    </Link>
  )
}

// Barra del celular. El "+" del centro abre el registro encima de la pantalla
// actual, sin navegar: es el camino más corto para anotar un gasto.
export function BottomNav() {
  const { pathname } = useLocation()
  const openMovementForm = useMovementForm()

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-center border-t border-line bg-canvas/95 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      {TAB_ITEMS.slice(0, 2).map((item) => (
        <Tab key={item.to} item={item} active={isActive(pathname, item.to)} />
      ))}
      <button
        type="button"
        onClick={() => openMovementForm()}
        aria-label="Nuevo movimiento"
        className="mx-auto flex size-13 items-center justify-center rounded-full bg-accent text-on-accent transition active:scale-95"
      >
        <Plus size={24} />
      </button>
      {TAB_ITEMS.slice(2).map((item) => (
        <Tab key={item.to} item={item} active={isActive(pathname, item.to)} />
      ))}
    </nav>
  )
}
