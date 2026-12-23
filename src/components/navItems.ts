import {
  ArrowRightLeft,
  CalendarDays,
  ChartNoAxesColumn,
  Download,
  Ellipsis,
  Gauge,
  HandCoins,
  House,
  PiggyBank,
  Repeat,
  Settings,
  Tag,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  description?: string // se muestra en la pantalla "Más"
}

const HOME: NavItem = { to: '/', label: 'Inicio', icon: House }
const MOVEMENTS: NavItem = { to: '/movimientos', label: 'Movimientos', icon: ArrowRightLeft }
const ACCOUNTS: NavItem = { to: '/cuentas', label: 'Cuentas', icon: Wallet }

export const PLANNING_ITEMS: NavItem[] = [
  { to: '/presupuestos', label: 'Presupuestos', icon: Gauge, description: 'Cuánto quieres gastar al mes' },
  { to: '/ahorros', label: 'Ahorros', icon: PiggyBank, description: 'Dinero apartado para tus metas' },
  { to: '/suscripciones', label: 'Suscripciones', icon: Repeat, description: 'Pagos que se repiten' },
  { to: '/deudas', label: 'Deudas', icon: HandCoins, description: 'Lo que debes y cuánto falta' },
  { to: '/calendario', label: 'Calendario', icon: CalendarDays, description: 'Qué día toca pagar' },
]

export const INSIGHT_ITEMS: NavItem[] = [
  {
    to: '/estadisticas',
    label: 'Estadísticas',
    icon: ChartNoAxesColumn,
    description: 'En qué se va tu dinero',
  },
  { to: '/exportar', label: 'Exportar e importar', icon: Download, description: 'Tu estado de cuenta, PDF o Excel' },
]

export const ADJUST_ITEMS: NavItem[] = [
  { to: '/categorias', label: 'Categorías', icon: Tag, description: 'Cómo clasificas tus movimientos' },
  { to: '/configuracion', label: 'Configuración', icon: Settings, description: 'Perfil, moneda, colores y Apple Pay' },
]

// Escritorio: todo a la vista, en grupos.
export const SIDEBAR_GROUPS: NavItem[][] = [
  [HOME, MOVEMENTS, ACCOUNTS],
  PLANNING_ITEMS,
  [...INSIGHT_ITEMS, ADJUST_ITEMS[0]],
]

// Celular: lo de diario en la barra; el resto, a un toque en "Más".
const MORE: NavItem = { to: '/mas', label: 'Más', icon: Ellipsis }
export const TAB_ITEMS: NavItem[] = [HOME, MOVEMENTS, ACCOUNTS, MORE]

const MORE_PATHS = [...PLANNING_ITEMS, ...INSIGHT_ITEMS, ...ADJUST_ITEMS].map((item) => item.to).concat('/importar')

export function isActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  if (to === '/exportar' && pathname === '/importar') return true
  if (to === '/mas' && MORE_PATHS.some((path) => pathname.startsWith(path))) return true
  return pathname.startsWith(to)
}
