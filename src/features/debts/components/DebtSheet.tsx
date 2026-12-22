import { useState } from 'react'
import { AmountField, DateField, Segmented, SelectField, TextField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { dayOfMonth, today } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { amountToInput, parseAmount } from '../../../lib/format'
import type { Account } from '../../accounts/types'
import { createDebt, deleteDebt, updateDebt } from '../api/debts'
import type { Debt } from '../types'

const DEFAULT_COLOR = '#A7645C'

interface DebtSheetProps {
  debt: Debt | null
  accounts: Account[]
  onClose: () => void
}

export function DebtSheet({ debt, accounts, onClose }: DebtSheetProps) {
  const [name, setName] = useState(debt?.name ?? '')
  const [total, setTotal] = useState(debt ? amountToInput(debt.total_amount) : '')
  const [monthly, setMonthly] = useState(debt ? amountToInput(debt.monthly_payment) : '')
  const [interest, setInterest] = useState(debt?.interest_rate ? String(debt.interest_rate) : '')
  const [nextDue, setNextDue] = useState(debt?.next_due_date ?? today())
  const [accountId, setAccountId] = useState(debt?.account_id ?? accounts[0]?.id ?? '')
  const [cardId, setCardId] = useState(debt?.card_id ?? '')
  const [active, setActive] = useState(debt?.active ?? true)

  const cards = accounts.filter((account) => account.type === 'credito')
  const card = cards.find((account) => account.id === cardId)
  // El pago pasa de una cuenta a la tarjeta, así que las dos deben usar la misma moneda.
  const payers = card
    ? accounts.filter((account) => account.type !== 'credito' && account.currency === card.currency)
    : accounts
  const payer = payers.find((account) => account.id === accountId) ?? payers[0]

  async function handleSubmit() {
    if (!name.trim()) throw new FormError('Escribe qué debes o a quién.')
    const parsedTotal = parseAmount(total)
    if (!parsedTotal) throw new FormError('Escribe el total de la deuda.')
    const parsedMonthly = parseAmount(monthly)
    if (!parsedMonthly) throw new FormError('Escribe cuánto pagas al mes.')
    const parsedInterest = interest.trim() === '' ? null : parseAmount(interest)
    if (interest.trim() !== '' && parsedInterest === null) throw new FormError('Revisa el interés.')
    if (!payer) throw new FormError(`Primero crea una cuenta en ${card?.currency} de donde salga el pago.`)
    if (!nextDue) throw new FormError('Elige la fecha del próximo pago.')

    const input = {
      name: name.trim(),
      total_amount: parsedTotal,
      monthly_payment: parsedMonthly,
      interest_rate: parsedInterest || null,
      next_due_date: nextDue,
      payment_day: debt?.next_due_date === nextDue ? debt.payment_day : dayOfMonth(nextDue),
      account_id: payer.id,
      card_id: card?.id ?? null,
      color: debt?.color ?? DEFAULT_COLOR,
      active,
    }
    if (debt) await updateDebt(debt.id, input)
    else await createDebt(input)
  }

  return (
    <FormSheet
      title={debt ? debt.name : 'Nueva deuda'}
      submitLabel={debt ? 'Guardar cambios' : 'Crear deuda'}
      success={debt ? 'Deuda actualizada' : 'Deuda creada'}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        debt
          ? {
              question: `¿Eliminar "${debt.name}"? Los pagos que ya registraste como gasto no se borran.`,
              success: 'Deuda eliminada',
              action: () => deleteDebt(debt.id),
            }
          : undefined
      }
    >
      {debt && debt.remaining_balance > 0 && (
        <Segmented
          label="Estado"
          value={active ? 'activa' : 'archivada'}
          options={[
            { value: 'activa', label: 'Activa' },
            { value: 'archivada', label: 'Archivada' },
          ]}
          onChange={(value) => setActive(value === 'activa')}
        />
      )}
      <TextField
        label="¿Qué debes?"
        placeholder="Ej. iPhone a 12 meses"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <AmountField
        label="Total"
        value={total}
        disabled={debt !== null}
        hint={debt ? 'El total no se cambia: el saldo ya refleja tus pagos.' : undefined}
        onChange={(event) => setTotal(event.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <AmountField label="Pago al mes" value={monthly} onChange={(event) => setMonthly(event.target.value)} />
        <AmountField
          label="Interés anual %"
          placeholder="Sin interés"
          value={interest}
          onChange={(event) => setInterest(event.target.value)}
        />
      </div>
      <DateField label="Próximo pago" value={nextDue} onChange={setNextDue} />
      {cards.length > 0 && (
        <SelectField
          label="¿Está dentro de una tarjeta?"
          hint={
            card
              ? 'Inclúyela también en lo que debes en la tarjeta. Al pagar, bajan las dos.'
              : 'Por ejemplo, una compra a meses o un plan de pagos.'
          }
          value={cardId}
          onChange={(event) => setCardId(event.target.value)}
        >
          <option value="">No</option>
          {cards.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </SelectField>
      )}
      <SelectField
        label="¿De qué cuenta pagas?"
        value={payer?.id ?? ''}
        onChange={(event) => setAccountId(event.target.value)}
      >
        {payers.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
    </FormSheet>
  )
}
