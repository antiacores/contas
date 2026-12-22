import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { RowButton } from '../../../components/ui/layout'
import { formatCurrency } from '../../../lib/format'
import { formatDayHeading } from '../../../lib/dates'
import { useSettings } from '../../../lib/settings/useSettings'
import { movementTitle, signedAmount } from '../amounts'
import { useMovementForm } from '../movementForm'
import type { Movement, MovementType } from '../types'

const ICONS: Record<MovementType, typeof ArrowUpRight> = {
  gasto: ArrowUpRight,
  ingreso: ArrowDownLeft,
  transferencia: ArrowRightLeft,
  ajuste: SlidersHorizontal,
}

interface MovementRowProps {
  movement: Movement
  accountId?: string // cuenta desde la que se está viendo la lista
  showDate?: boolean
}

export function MovementRow({ movement, accountId, showDate = false }: MovementRowProps) {
  const { settings } = useSettings()
  const openMovementForm = useMovementForm()
  const Icon = ICONS[movement.type]
  const isTransfer = movement.type === 'transferencia'
  const amount = isTransfer && !accountId ? movement.amount : signedAmount(movement, accountId)
  const isReceiving = isTransfer && accountId !== undefined && movement.transfer_account_id === accountId
  const currency = (isReceiving ? movement.transfer_account_currency : movement.account_currency) ?? settings.currency
  const title = movementTitle(movement)

  const details = [
    showDate && formatDayHeading(movement.date),
    movement.category_name !== title && movement.category_name,
    isTransfer ? `${movement.account_name} → ${movement.transfer_account_name}` : movement.account_name,
    ...movement.tags.map((tag) => `#${tag}`),
  ].filter(Boolean)

  // Solo el ingreso lleva color y signo "+". Si cada gasto fuera rojo, la lista
  // entera se sentiría como una alarma.
  const isIncome = amount > 0 && !isTransfer
  return (
    <RowButton
      onClick={() => openMovementForm(movement)}
      leading={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunken text-muted">
          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        </span>
      }
      title={title}
      subtitle={details.join(' · ')}
      value={
        <span className={isIncome ? 'text-success-ink' : ''}>
          {isIncome && '+'}
          {formatCurrency(amount, currency)}
        </span>
      }
    />
  )
}
