import { useState } from 'react'
import { ArrowRightLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AmountField, Segmented, SelectField, TextField } from '../../../components/ui/fields'
import { buttonClass } from '../../../components/ui/buttonClass'
import { FormSheet } from '../../../components/ui/FormSheet'
import { FormError } from '../../../lib/FormError'
import { amountToInput, parseAmount } from '../../../lib/format'
import { CURRENCY_LABELS, type Currency } from '../../../lib/settings/types'
import { useSettings } from '../../../lib/settings/useSettings'
import { createAccount, deleteAccount, updateAccount } from '../api/accounts'
import { BANKS, getBankById } from '../banks'
import { ACCOUNT_TYPE_LABELS, type Account, type AccountType } from '../types'

const OTHER_BANK = 'otro'
const DEFAULT_COLOR = '#817768'

export function AccountSheet({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const { settings } = useSettings()
  const knownBank = getBankById(account?.bank ?? null)
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'debito')
  const [bankId, setBankId] = useState(knownBank?.id ?? (account?.bank ? OTHER_BANK : ''))
  const [bankName, setBankName] = useState(knownBank ? '' : (account?.bank ?? ''))
  const [currency, setCurrency] = useState(account?.currency ?? settings.currency)
  const [balance, setBalance] = useState(account ? amountToInput(account.initial_balance) : '')
  // En crédito lo normal es deber; en las demás, tener dinero.
  const [isNegative, setIsNegative] = useState(account ? account.initial_balance < 0 : false)
  const [creditLimit, setCreditLimit] = useState(account?.credit_limit ? amountToInput(account.credit_limit) : '')

  const isCredit = type === 'credito'

  async function handleSubmit() {
    if (!name.trim()) throw new FormError('Ponle un nombre a la cuenta.')
    const parsedBalance = balance.trim() === '' ? 0 : parseAmount(balance)
    if (parsedBalance === null) throw new FormError('Revisa el saldo: solo números, por ejemplo 1,500.')

    let limit: number | null = null
    if (isCredit && creditLimit.trim() !== '') {
      limit = parseAmount(creditLimit)
      if (!limit) throw new FormError('Revisa el límite de crédito.')
    }

    const input = {
      name: name.trim(),
      type,
      bank: bankId === OTHER_BANK ? bankName.trim() || null : bankId || null,
      color: account?.color ?? DEFAULT_COLOR,
      currency,
      initial_balance: isCredit || isNegative ? -parsedBalance || 0 : parsedBalance,
      credit_limit: limit,
    }
    if (account) await updateAccount(account.id, input)
    else await createAccount(input)
  }

  return (
    <FormSheet
      title={account ? account.name : 'Nueva cuenta'}
      submitLabel={account ? 'Guardar cambios' : 'Crear cuenta'}
      success={account ? 'Cuenta actualizada' : 'Cuenta creada'}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        account
          ? {
              question: `¿Eliminar "${account.name}"? También podrían borrarse sus movimientos. No se puede deshacer.`,
              success: 'Cuenta eliminada',
              action: () => deleteAccount(account.id),
            }
          : undefined
      }
    >
      {account && (
        <Link to={`/movimientos?cuenta=${account.id}`} className={buttonClass('secondary')}>
          <ArrowRightLeft size={18} aria-hidden="true" />
          Ver sus movimientos
        </Link>
      )}

      <TextField
        label="Nombre"
        placeholder="Ej. Nómina"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />

      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Tipo" value={type} onChange={(event) => setType(event.target.value as AccountType)}>
          {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField label="Banco" value={bankId} onChange={(event) => setBankId(event.target.value)}>
          <option value="">Ninguno</option>
          {BANKS.map((bank) => (
            <option key={bank.id} value={bank.id}>
              {bank.name}
            </option>
          ))}
        </SelectField>
      </div>

      {bankId === OTHER_BANK && (
        <TextField label="Nombre del banco" value={bankName} onChange={(event) => setBankName(event.target.value)} />
      )}

      <SelectField
        label="Moneda"
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        hint={
          currency !== settings.currency
            ? `En los totales se convierte a ${settings.currency} con el tipo de cambio del día.`
            : undefined
        }
      >
        {(Object.keys(CURRENCY_LABELS) as Currency[]).map((code) => (
          <option key={code} value={code}>
            {CURRENCY_LABELS[code]}
          </option>
        ))}
      </SelectField>

      {isCredit && (
        <AmountField
          label="Límite de crédito (opcional)"
          hint="Sirve para saber cuánto tienes disponible."
          value={creditLimit}
          onChange={(event) => setCreditLimit(event.target.value)}
        />
      )}

      <AmountField
        label={isCredit ? (account ? 'Lo que debías al empezar' : 'Lo que debes hoy') : 'Saldo al empezar'}
        hint={
          account
            ? 'Es el punto de partida, antes de tus movimientos.'
            : isCredit
              ? 'Con intereses y comisiones. Puede ser más que tu límite.'
              : 'Lo que tienes hoy en esta cuenta.'
        }
        value={balance}
        onChange={(event) => setBalance(event.target.value)}
      />
      {!isCredit && isNegative && (
        <Segmented
          label="Signo del saldo inicial"
          value="negativo"
          options={[
            { value: 'positivo', label: 'A favor' },
            { value: 'negativo', label: 'En contra' },
          ]}
          onChange={(value) => setIsNegative(value === 'negativo')}
        />
      )}
    </FormSheet>
  )
}
