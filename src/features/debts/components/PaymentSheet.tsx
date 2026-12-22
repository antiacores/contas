import { useState } from 'react'
import { AmountField, DateField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { today } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { amountToInput, formatCurrency, parseAmount } from '../../../lib/format'
import { useSettings } from '../../../lib/settings/useSettings'
import { registerDebtPayment } from '../api/debts'
import type { Debt } from '../types'

export function PaymentSheet({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const { settings } = useSettings()
  const [amount, setAmount] = useState(amountToInput(Math.min(debt.monthly_payment, debt.remaining_balance)))
  const [date, setDate] = useState(today())
  const remaining = formatCurrency(debt.remaining_balance, debt.account_currency ?? settings.currency)

  async function handleSubmit() {
    const parsed = parseAmount(amount)
    if (!parsed) throw new FormError('Escribe un monto mayor a cero.')
    if (parsed > debt.remaining_balance) throw new FormError(`Solo te falta pagar ${remaining}.`)
    if (!date) throw new FormError('Elige una fecha.')
    await registerDebtPayment(debt, parsed, date)
  }

  return (
    <FormSheet
      title={`Pagar ${debt.name}`}
      submitLabel="Registrar pago"
      success="Pago registrado"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <AmountField
        label="Monto"
        hint={`Te falta pagar ${remaining}. Sale de ${debt.account_name}.`}
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
      />
      <DateField label="Fecha" value={date} onChange={setDate} shortcuts />
    </FormSheet>
  )
}
