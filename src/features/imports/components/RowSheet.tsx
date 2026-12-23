import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { SelectField } from '../../../components/ui/fields'
import { Sheet } from '../../../components/ui/Sheet'
import { formatLongDate } from '../../../lib/dates'
import { formatCurrency } from '../../../lib/format'
import type { Account } from '../../accounts/types'
import type { Category } from '../../categories/types'
import type { Movement, MovementInput } from '../../movements/types'
import { findOtherSide, type RowEdit } from '../plan'

interface RowSheetProps {
  movement: MovementInput // como lo entiende el archivo, sin cambios de la persona
  edit: RowEdit
  accounts: Account[]
  categories: Category[]
  existing: Movement[]
  onSave: (edit: RowEdit) => void
  onClose: () => void
}

export function RowSheet({ movement, edit, accounts, categories, existing, onSave, onClose }: RowSheetProps) {
  const [transferAccountId, setTransferAccountId] = useState(edit.transferAccountId ?? '')
  const [categoryId, setCategoryId] = useState(edit.categoryId ?? movement.category_id ?? '')
  const [closing, setClosing] = useState(false)

  const account = accounts.find((item) => item.id === movement.account_id)!
  const isOutgoing = movement.type === 'gasto'
  // Entre monedas distintas hace falta saber cuánto llegó, y el estado de cuenta no lo dice.
  const others = accounts.filter((item) => item.id !== account.id && item.currency === account.currency)
  const otherSide = transferAccountId ? findOtherSide(movement, transferAccountId, existing) : null

  function handleSave() {
    onSave({ transferAccountId: transferAccountId || undefined, categoryId })
    setClosing(true)
  }

  return (
    <Sheet title={movement.description ?? 'Movimiento'} onClose={onClose} closing={closing}>
      <div className="flex flex-col gap-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <p className="text-sm text-muted">
          {formatLongDate(movement.date)} · {account.name} ·{' '}
          <span className="tabular">{formatCurrency(movement.amount, account.currency)}</span>
        </p>
        <SelectField
          label={isOutgoing ? '¿Fue a otra de tus cuentas?' : '¿Vino de otra de tus cuentas?'}
          value={transferAccountId}
          onChange={(event) => setTransferAccountId(event.target.value)}
          hint={
            isOutgoing
              ? 'Elígela si pagaste tu tarjeta o moviste dinero tuyo. Así no cuenta como gasto.'
              : 'Elígela si tú pagaste esta tarjeta o moviste dinero tuyo.'
          }
        >
          <option value="">No</option>
          {others.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
        {otherSide && (
          <p role="alert" className="rounded-card bg-sunken px-4 py-3 text-sm text-soft">
            Esa cuenta ya tiene este dinero anotado el {formatLongDate(otherSide.date)}. Si lo agregas como traspaso, se
            contará dos veces: borra antes el otro movimiento.
          </p>
        )}
        {!transferAccountId && (
          <SelectField label="Categoría" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Sin categoría</option>
            {categories
              .filter((category) => category.type === movement.type)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </SelectField>
        )}
        <Button onClick={handleSave}>Listo</Button>
      </div>
    </Sheet>
  )
}
