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
      className={`relative flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition duration-300 ease-spring active:scale-90 tracking-tight min-[410px]:text-[11px] ${
        active ? 'text-ink' : 'text-muted'
      }`}
    >
      <Icon
        size={22}
        strokeWidth={active ? 2.25 : 1.75}
        aria-hidden="true"
        className={active ? 'animate-pop' : undefined}
      />
      {item.label}
    </Link>
  )
}

const PLUS_COLUMN = 2

// Barra del celular: una cápsula de vidrio que flota sobre la pantalla. El "+" del
// centro abre el registro encima de lo que estés viendo, sin navegar: es el camino
// más corto para anotar un gasto.
export function BottomNav() {
  const { pathname } = useLocation()
  const openMovementForm = useMovementForm()
  const index = TAB_ITEMS.findIndex((item) => isActive(pathname, item.to))
  const column = index < PLUS_COLUMN ? index : index + 1

  return (
    <nav
      aria-label="Principal"
      className="glass fixed inset-x-2 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.5rem))] z-40 mx-auto grid max-w-md grid-cols-5 items-center rounded-full p-1 min-[360px]:inset-x-4 md:hidden"
    >
      {index !== -1 && (
        // La gota que se desliza hasta la pestaña elegida.
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] transition-transform duration-500 ease-spring"
          style={{ transform: `translateX(${column * 100}%)` }}
        >
          <span key={column} className="glass-lens animate-stretch block size-full rounded-full" />
        </span>
      )}
      {TAB_ITEMS.slice(0, PLUS_COLUMN).map((item) => (
        <Tab key={item.to} item={item} active={isActive(pathname, item.to)} />
      ))}
      <button
        type="button"
        onClick={() => openMovementForm()}
        aria-label="Nuevo movimiento"
        className="group glass-dark relative mx-auto flex size-13 items-center justify-center rounded-full text-on-accent transition duration-300 ease-spring active:scale-85"
      >
        <Plus size={24} className="transition duration-300 ease-spring group-active:rotate-90" />
      </button>
      {TAB_ITEMS.slice(PLUS_COLUMN).map((item) => (
        <Tab key={item.to} item={item} active={isActive(pathname, item.to)} />
      ))}
    </nav>
  )
}
