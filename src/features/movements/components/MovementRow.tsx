import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, SlidersHorizontal } from 'lucide-react'
import { RowButton } from '../../../components/ui/layout'
import { formatCurrency } from '../../../lib/format'
import { formatDayHeading } from '../../../lib/dates'
import { useSettings } from '../../../lib/settings/useSettings'
import { CategoryBadge } from '../../categories/components/CategoryBadge'
import { movementTitle, signedAmount } from '../amounts'
import { useMovementForm } from '../movementForm'
import type { Movement, MovementType } from '../types'

const ICONS: Record<MovementType, typeof ArrowUpRight> = {
  gasto: ArrowUpRight,
  ingreso: ArrowDownLeft,
  transferencia: ArrowRightLeft,
  ajuste: SlidersHorizontal,
}

// Sin categoría, la flecha ocupa el lugar del icono.
const PLAIN_TONES: Record<MovementType, string> = {
  gasto: 'text-error-ink',
  ingreso: 'text-success-ink',
  transferencia: 'text-muted',
  ajuste: 'text-muted',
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

  // La flecha pequeña distingue gasto e ingreso por forma y color (D-023). El monto solo
  // lleva color en el ingreso: con cada gasto en rojo, la lista se sentiría como una alarma.
  const isIncome = amount > 0 && !isTransfer
  return (
    <RowButton
      onClick={() => openMovementForm(movement)}
      leading={
        movement.category_name ? (
          <span className="relative">
            <CategoryBadge
              name={movement.category_name}
              icon={movement.category_icon}
              color={movement.category_color}
            />
            <span
              aria-hidden="true"
              className={`absolute -right-1 -bottom-1 flex size-[18px] items-center justify-center rounded-full text-surface ring-2 ring-surface ${
                movement.type === 'ingreso' ? 'bg-success-ink' : 'bg-error-ink'
              }`}
            >
              <Icon size={12} strokeWidth={2.75} />
            </span>
          </span>
        ) : (
          <span
            aria-hidden="true"
            className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-sunken ${PLAIN_TONES[movement.type]}`}
          >
            <Icon size={18} strokeWidth={1.75} />
          </span>
        )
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
