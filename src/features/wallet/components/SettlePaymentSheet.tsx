import { useState } from 'react'
import { AmountField, SelectField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { formatDayHeading } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { parseAmount } from '../../../lib/format'
import { useAccounts } from '../../accounts/useAccounts'
import { deleteWalletPayment, settleWalletPayment } from '../api/wallet'
import { cardLabel, paymentAmount, type WalletCard, type WalletPayment } from '../types'

interface SettlePaymentSheetProps {
  payment: WalletPayment
  cards: WalletCard[]
  onClose: () => void
}

export function SettlePaymentSheet({ payment, cards, onClose }: SettlePaymentSheetProps) {
  const { accounts } = useAccounts()
  const [accountId, setAccountId] = useState(cards.find((card) => card.name === payment.card)?.account_id ?? '')
  const [amount, setAmount] = useState('')

  const account = accounts.find((item) => item.id === accountId)
  const isForeign = Boolean(payment.currency && account && payment.currency !== account.currency)
  const needsAmount = payment.amount === null || isForeign

  async function handleSubmit() {
    if (!account) throw new FormError('Elige una cuenta.')
    const charged = needsAmount ? parseAmount(amount) : payment.amount
    if (!charged) throw new FormError('Escribe un monto mayor a cero.')
    await settleWalletPayment(payment.id, account.id, charged)
  }

  return (
    <FormSheet
      title={payment.merchant ?? 'Pago con Apple Pay'}
      submitLabel="Anotar gasto"
      success="Gasto anotado"
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={{
        question: '¿Descartar este pago? No se anotará en Contas.',
        success: 'Pago descartado',
        action: () => deleteWalletPayment(payment.id),
      }}
    >
      <p className="text-[15px] text-soft">
        {formatDayHeading(payment.date)} con {cardLabel(payment.card)}
        {payment.amount !== null && ` · ${paymentAmount(payment, account?.currency)}`}
      </p>
      <SelectField
        label="¿Qué cuenta es en Contas?"
        hint="Los próximos pagos con esta tarjeta se anotarán ahí."
        value={accountId}
        onChange={(event) => setAccountId(event.target.value)}
      >
        <option value="">Elige una cuenta</option>
        {accounts.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </SelectField>
      {account && needsAmount && (
        <AmountField
          label={`Lo que te cobraron en ${account.currency}`}
          hint={isForeign ? 'Lo ves en la app de tu banco.' : 'El iPhone no mandó el monto.'}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      )}
    </FormSheet>
  )
}
