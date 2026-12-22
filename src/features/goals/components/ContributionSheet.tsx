import { useState } from 'react'
import { AmountField, DateField, Segmented, SelectField, TextField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { today } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { formatCurrency, parseAmount } from '../../../lib/format'
import { useSettings } from '../../../lib/settings/useSettings'
import type { Account } from '../../accounts/types'
import { createContribution } from '../api/contributions'
import type { Goal } from '../types'

interface ContributionSheetProps {
  goal: Goal
  accounts: Account[]
  onClose: () => void
}

export function ContributionSheet({ goal, accounts, onClose }: ContributionSheetProps) {
  const { settings } = useSettings()
  const [mode, setMode] = useState<'apartar' | 'retirar'>('apartar')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const isWithdrawal = mode === 'retirar'

  async function handleSubmit() {
    const parsed = parseAmount(amount)
    if (!parsed) throw new FormError('Escribe un monto mayor a cero.')
    if (isWithdrawal && parsed > goal.current_amount) {
      throw new FormError(`Solo tienes ${formatCurrency(goal.current_amount, settings.currency)} en este ahorro.`)
    }
    if (!date) throw new FormError('Elige una fecha.')
    await createContribution({
      goal_id: goal.id,
      account_id: accountId,
      amount: isWithdrawal ? -parsed : parsed,
      date,
      note: note.trim() || null,
    })
  }

  return (
    <FormSheet
      title={goal.name}
      submitLabel={isWithdrawal ? 'Retirar' : 'Apartar'}
      success={isWithdrawal ? 'Retiro guardado' : 'Buen trabajo. Dinero apartado'}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <Segmented
        label="Qué quieres hacer"
        value={mode}
        options={[
          { value: 'apartar', label: 'Apartar' },
          { value: 'retirar', label: 'Retirar' },
        ]}
        onChange={setMode}
      />
      <AmountField label="Monto" data-autofocus value={amount} onChange={(event) => setAmount(event.target.value)} />
      <SelectField
        label={isWithdrawal ? '¿A qué cuenta regresa?' : '¿De qué cuenta sale?'}
        value={accountId}
        onChange={(event) => setAccountId(event.target.value)}
      >
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
      <DateField label="Fecha" value={date} onChange={setDate} shortcuts />
      <TextField
        label="Nota (opcional)"
        placeholder="Ej. Aguinaldo"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </FormSheet>
  )
}
