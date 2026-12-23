import { useState } from 'react'
import { AmountField, DateField, Segmented } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { today } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { amountToInput, formatCurrency, parseAmount } from '../../../lib/format'
import { useSettings } from '../../../lib/settings/useSettings'
import { registerDebtPayment } from '../api/debts'
import type { Account } from '../../accounts/types'
import type { Debt } from '../types'

type Mode = 'aparte' | 'junto'

const MODES: { value: Mode; label: string }[] = [
  { value: 'aparte', label: 'Solo este pago' },
  { value: 'junto', label: 'Con toda la tarjeta' },
]

interface PaymentSheetProps {
  debt: Debt
  card: Account | undefined // la tarjeta donde está la deuda, si está en una
  onClose: () => void
}

export function PaymentSheet({ debt, card, onClose }: PaymentSheetProps) {
  const { settings } = useSettings()
  const [amount, setAmount] = useState(amountToInput(Math.min(debt.monthly_payment, debt.remaining_balance)))
  const [mode, setMode] = useState<Mode>('aparte')
  const [date, setDate] = useState(today())
  const remaining = formatCurrency(debt.remaining_balance, debt.account_currency ?? settings.currency)

  async function handleSubmit() {
    const parsed = parseAmount(amount)
    if (!parsed) throw new FormError('Escribe un monto mayor a cero.')
    if (parsed > debt.remaining_balance) throw new FormError(`Solo te falta pagar ${remaining}.`)
    if (!date) throw new FormError('Elige una fecha.')
    await registerDebtPayment(debt, parsed, date, mode === 'aparte')
  }

  return (
    <FormSheet
      title={`Pagar ${debt.name}`}
      submitLabel="Registrar pago"
      success="Pago registrado"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {card && (
        <div className="flex flex-col gap-2">
          <Segmented label="Cómo lo pagaste" value={mode} options={MODES} onChange={setMode} />
          <p className="text-[13px] text-muted">
            {mode === 'aparte'
              ? `Pasa el dinero de ${debt.account_name} a ${card.name}.`
              : `Solo baja lo que te falta aquí, sin mover tus cuentas. El pago de ${card.name} regístralo aparte.`}
          </p>
        </div>
      )}
      <AmountField
        label="Monto"
        hint={card ? `Te falta pagar ${remaining}.` : `Te falta pagar ${remaining}. Sale de ${debt.account_name}.`}
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <DateField label="Fecha" value={date} onChange={setDate} shortcuts />
    </FormSheet>
  )
}
