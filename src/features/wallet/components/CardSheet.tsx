import { useState } from 'react'
import { SelectField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { useAccounts } from '../../accounts/useAccounts'
import { deleteWalletCard, setWalletCardAccount } from '../api/wallet'
import { cardLabel, type WalletCard } from '../types'

export function CardSheet({ card, onClose }: { card: WalletCard; onClose: () => void }) {
  const { accounts } = useAccounts()
  const [accountId, setAccountId] = useState(card.account_id)

  return (
    <FormSheet
      title={cardLabel(card.name)}
      submitLabel="Guardar cambios"
      success="Tarjeta actualizada"
      onClose={onClose}
      onSubmit={() => setWalletCardAccount(card.name, accountId)}
      remove={{
        question: '¿Olvidar esta tarjeta? Con el siguiente pago, Contas te preguntará de qué cuenta es.',
        success: 'Tarjeta olvidada',
        action: () => deleteWalletCard(card.name),
      }}
    >
      <SelectField
        label="Cuenta en Contas"
        hint="Cambia solo los próximos pagos. Los que ya se anotaron se quedan donde están."
        value={accountId}
        onChange={(event) => setAccountId(event.target.value)}
      >
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </SelectField>
    </FormSheet>
  )
}
