import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Banknote, CreditCard, GripVertical, PiggyBank, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import { BrandBadge } from '../../../components/BrandBadge'
import { RowButton } from '../../../components/ui/layout'
import { formatCurrency } from '../../../lib/format'
import { creditStatus } from '../credit'
import { getBankById } from '../banks'
import { ACCOUNT_TYPE_LABELS, type Account, type AccountType } from '../types'

const TYPE_ICONS: Record<AccountType, LucideIcon> = {
  debito: Wallet,
  credito: CreditCard,
  ahorro: PiggyBank,
  efectivo: Banknote,
  nomina: Wallet,
  inversion: TrendingUp,
}

function AccountBadge({ account }: { account: Account }) {
  const bank = getBankById(account.bank)
  if (account.bank) return <BrandBadge name={bank?.name ?? account.bank} domain={bank?.domain} />

  const Icon = TYPE_ICONS[account.type]
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted">
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}

export function AccountRow({ account, onOpen }: { account: Account; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: account.id })

  const available =
    account.type === 'credito' && account.credit_limit
      ? creditStatus(account.credit_limit + account.current_balance, account.currency)
      : null

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-center ${isDragging ? 'relative z-10 bg-surface opacity-80' : ''}`}
    >
      <RowButton
        onClick={onOpen}
        leading={<AccountBadge account={account} />}
        title={account.name}
        subtitle={
          // En dos renglones si no cabe: aquí el monto importa más que la altura.
          available ? <span className="block whitespace-normal">{available}</span> : ACCOUNT_TYPE_LABELS[account.type]
        }
        value={formatCurrency(account.current_balance, account.currency)}
      />
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reordenar ${account.name}`}
        className="flex h-16 w-10 shrink-0 cursor-grab touch-none items-center justify-center text-line-strong hover:text-muted active:cursor-grabbing"
      >
        <GripVertical size={16} aria-hidden="true" />
      </button>
    </li>
  )
}
