import { useState } from 'react'
import { ArrowRightLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AmountField, Chip, DateField, Segmented, SelectField, TextField } from '../../../components/ui/fields'
import { buttonClass } from '../../../components/ui/buttonClass'
import { Button } from '../../../components/ui/Button'
import { FormSheet } from '../../../components/ui/FormSheet'
import { Sheet } from '../../../components/ui/Sheet'
import { Skeleton } from '../../../components/ui/states'
import { today } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { amountToInput, parseAmount } from '../../../lib/format'
import { useAuth } from '../../../lib/auth/useAuth'
import { useCurrencyRates } from '../../../lib/useCurrencyRates'
import { creditStatus } from '../../accounts/credit'
import type { Account } from '../../accounts/types'
import { useAccounts } from '../../accounts/useAccounts'
import { resolveIcon } from '../../categories/icons'
import type { Category } from '../../categories/types'
import { useCategories } from '../../categories/useCategories'
import { createMovement, deleteMovement, updateMovement } from '../api/movements'
import { removeReceipt, uploadReceipt } from '../api/receipts'
import type { Movement, MovementInput, MovementType } from '../types'
import { frequentTags, parseTags, toggleTag } from '../tags'
import { useMovements } from '../useMovements'
import { ReceiptField, type Receipt } from './ReceiptField'

const LAST_ACCOUNT_KEY = 'contas:last-account'

const TYPE_OPTIONS: { value: MovementType; label: string }[] = [
  { value: 'gasto', label: 'Gasto' },
  { value: 'ingreso', label: 'Ingreso' },
  { value: 'transferencia', label: 'Traspaso' },
  { value: 'ajuste', label: 'Ajuste' },
]

const SAVED_MESSAGES: Record<MovementType, string> = {
  gasto: 'Gasto guardado',
  ingreso: 'Ingreso guardado',
  transferencia: 'Traspaso guardado',
  ajuste: 'Ajuste guardado',
}

interface MovementSheetProps {
  movement: Movement | null // null = nuevo
  onClose: () => void
}

export function MovementSheet({ movement, onClose }: MovementSheetProps) {
  const { accounts, loading, error } = useAccounts()
  const { categories } = useCategories()

  if (loading || error || accounts.length === 0) {
    return (
      <Sheet title="Nuevo movimiento" onClose={onClose}>
        {loading ? (
          <Skeleton className="mb-6 h-64" />
        ) : (
          <div className="flex flex-col gap-5 pt-2 pb-8">
            <p className="text-soft">
              {error ?? 'Primero crea una cuenta: puede ser tu tarjeta, tu nómina o el efectivo que traes.'}
            </p>
            {!error && (
              <Link to="/cuentas" onClick={onClose} className={buttonClass()}>
                Crear una cuenta
              </Link>
            )}
          </div>
        )}
      </Sheet>
    )
  }
  return <MovementForm movement={movement} accounts={accounts} categories={categories} onClose={onClose} />
}

// Las categorías que más usas van primero, para no tener que buscarlas.
function sortByUse(categories: Category[], recent: Movement[]): Category[] {
  const uses = new Map<string, number>()
  for (const { category_id } of recent) {
    if (category_id) uses.set(category_id, (uses.get(category_id) ?? 0) + 1)
  }
  return [...categories].sort((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0))
}

function initialAccountId(movement: Movement | null, accounts: Account[]): string {
  const candidate = movement?.account_id ?? localStorage.getItem(LAST_ACCOUNT_KEY)
  return accounts.some((account) => account.id === candidate) ? candidate! : accounts[0].id
}

function MovementForm({
  movement,
  accounts,
  categories,
  onClose,
}: MovementSheetProps & { accounts: Account[]; categories: Category[] }) {
  const { user } = useAuth()
  const { movements: recent } = useMovements({ limit: 60 })
  const [type, setType] = useState<MovementType>(movement?.type ?? 'gasto')
  const [amount, setAmount] = useState(movement ? amountToInput(movement.amount) : '')
  const [isNegative, setIsNegative] = useState(movement ? movement.amount < 0 : false)
  const [accountId, setAccountId] = useState(() => initialAccountId(movement, accounts))
  const [transferAccountId, setTransferAccountId] = useState(movement?.transfer_account_id ?? '')
  // null: se propone lo que da el tipo de cambio del día, hasta que la persona lo corrige.
  const [received, setReceived] = useState(movement?.transfer_amount ? amountToInput(movement.transfer_amount) : null)
  const [categoryId, setCategoryId] = useState(movement?.category_id ?? '')
  const [description, setDescription] = useState(movement?.description ?? '')
  const [note, setNote] = useState(movement?.note ?? '')
  const [tagsText, setTagsText] = useState(movement?.tags.join(', ') ?? '')
  const [receipt, setReceipt] = useState<Receipt>(movement?.receipt_path ?? null)
  // Escondidas al empezar: registrar un gasto debe seguir siendo cosa de segundos.
  const [showDetails, setShowDetails] = useState(
    Boolean(movement?.note || movement?.tags.length || movement?.receipt_path),
  )
  const [date, setDate] = useState(movement?.date ?? today())

  const account = accounts.find((item) => item.id === accountId) ?? accounts[0]
  const target = type === 'transferencia' ? accounts.find((item) => item.id === transferAccountId) : undefined
  const isExchange = target !== undefined && target.currency !== account.currency
  const rates = useCurrencyRates(isExchange ? [account.currency] : [], target?.currency ?? account.currency)
  const suggested = rates.convert(parseAmount(amount) ?? 0, account.currency)
  const receivedText = received ?? (isExchange && suggested > 0 ? suggested.toFixed(2) : '')
  const hasCategory = type === 'gasto' || type === 'ingreso'
  const options = hasCategory
    ? sortByUse(
        categories.filter((category) => category.type === type),
        recent,
      )
    : []
  const tags = parseTags(tagsText)
  const suggestedTags = frequentTags(recent)
  const credit =
    account.type === 'credito' && account.credit_limit != null ? account.credit_limit + account.current_balance : null
  // Al editar, lo que ya se había cargado a la tarjeta no cuenta dos veces.
  const alreadyCharged = movement?.type === 'gasto' && movement.account_id === account.id ? movement.amount : 0
  const afterCharge = credit === null ? null : credit + alreadyCharged - (parseAmount(amount) ?? 0)

  // Un abono puede pagarlo otra persona directo a la tarjeta: se queda así y no toca
  // ninguna cuenta. Si salió de una cuenta propia, como traspaso baja en las dos.
  const isCardPayment = type === 'ingreso' && account.type === 'credito'
  const payers = accounts.filter((item) => item.type !== 'credito')
  const payer = payers.find((item) => item.currency === account.currency) ?? payers[0]

  function changeToTransfer() {
    setType('transferencia')
    setTransferAccountId(account.id)
    setAccountId(payer.id)
    setReceived(null)
  }

  async function handleSubmit() {
    const parsed = parseAmount(amount)
    if (!parsed) throw new FormError('Escribe un monto mayor a cero.')
    if (!date) throw new FormError('Elige una fecha.')

    if (type === 'transferencia') {
      if (!target) throw new FormError('Elige a qué cuenta llega el dinero.')
      if (target.id === account.id) throw new FormError('Elige dos cuentas distintas.')
      if (isExchange && !parseAmount(receivedText)) throw new FormError(`Escribe cuánto llegó a ${target.name}.`)
    }

    const input = {
      type,
      amount: type === 'ajuste' && isNegative ? -parsed : parsed,
      account_id: account.id,
      transfer_account_id: type === 'transferencia' ? transferAccountId : null,
      transfer_amount: isExchange ? parseAmount(receivedText) : null,
      category_id: options.some((category) => category.id === categoryId) ? categoryId : null,
      description: description.trim() || null,
      note: note.trim() || null,
      tags,
      date,
    }
    await saveWithReceipt(input)
    localStorage.setItem(LAST_ACCOUNT_KEY, account.id)
  }

  // Primero la foto y luego el movimiento, para que nunca apunte a una foto que no
  // existe. Si el movimiento no se guarda, la foto nueva se quita.
  async function saveWithReceipt(input: MovementInput) {
    const uploaded = receipt instanceof Blob ? await uploadReceipt(user!.id, receipt) : null
    const receipt_path = receipt instanceof Blob ? uploaded : receipt
    try {
      if (movement) await updateMovement(movement.id, { ...input, receipt_path })
      else await createMovement({ ...input, receipt_path })
    } catch (error) {
      if (uploaded) void removeReceipt(uploaded)
      throw error
    }
    if (movement?.receipt_path && movement.receipt_path !== receipt_path) void removeReceipt(movement.receipt_path)
  }

  async function handleDelete(saved: Movement) {
    await deleteMovement(saved.id)
    if (saved.receipt_path) void removeReceipt(saved.receipt_path)
  }

  return (
    <FormSheet
      title={movement ? 'Editar movimiento' : 'Nuevo movimiento'}
      submitLabel="Guardar"
      success={SAVED_MESSAGES[type]}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        movement
          ? {
              question: '¿Eliminar este movimiento? El saldo de la cuenta se ajustará.',
              success: 'Movimiento eliminado',
              action: () => handleDelete(movement),
            }
          : undefined
      }
    >
      <Segmented label="Tipo de movimiento" value={type} options={TYPE_OPTIONS} onChange={setType} />

      <label className="flex flex-col items-center gap-1 py-1">
        <span className="sr-only">Monto</span>
        <input
          inputMode="decimal"
          autoComplete="off"
          data-autofocus={movement ? undefined : true}
          placeholder="$0"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="tabular w-full bg-transparent text-center !text-5xl font-semibold tracking-tight placeholder:text-line-strong focus:outline-none"
        />
        <span className="text-[13px] text-muted">
          {account.currency}
          {type === 'gasto' &&
            credit !== null &&
            afterCharge !== null &&
            ` · ${creditStatus(afterCharge < 0 ? afterCharge : credit, account.currency)}`}
        </span>
      </label>

      {type === 'ajuste' && (
        <Segmented
          label="Dirección del ajuste"
          value={isNegative ? 'restar' : 'sumar'}
          options={[
            { value: 'sumar', label: 'Sumar al saldo' },
            { value: 'restar', label: 'Restar del saldo' },
          ]}
          onChange={(value) => setIsNegative(value === 'restar')}
        />
      )}

      {options.length > 0 && (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium text-soft">Categoría</legend>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-hide sm:mx-0 sm:flex-wrap sm:px-0">
            {options.map((category) => {
              const { Icon } = resolveIcon(category.icon, category.name)
              return (
                <Chip
                  key={category.id}
                  selected={category.id === categoryId}
                  onClick={() => setCategoryId(category.id === categoryId ? '' : category.id)}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                    {category.name}
                  </span>
                </Chip>
              )
            })}
          </div>
        </fieldset>
      )}

      <div className={type === 'transferencia' ? 'grid grid-cols-2 gap-3' : ''}>
        <SelectField
          label={type === 'transferencia' ? 'Sale de' : 'Cuenta'}
          value={account.id}
          onChange={(event) => {
            setAccountId(event.target.value)
            setReceived(null)
          }}
        >
          {accounts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
        {type === 'transferencia' && (
          <SelectField
            label="Llega a"
            value={transferAccountId}
            onChange={(event) => {
              setTransferAccountId(event.target.value)
              setReceived(null)
            }}
          >
            <option value="">Elige</option>
            {accounts
              .filter((item) => item.id !== account.id)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </SelectField>
        )}
      </div>

      {isCardPayment && (
        <div className="flex flex-col items-start gap-3 rounded-input bg-sunken p-4">
          <p className="text-[13px] text-soft">
            Baja lo que debes en {account.name} y no cuenta como ingreso.
            {payer && ' Si lo pagó otra persona, déjalo así. Si salió de una cuenta tuya, pásalo a traspaso.'}
          </p>
          {payer && (
            <Button variant="secondary" size="sm" onClick={changeToTransfer}>
              <ArrowRightLeft size={18} aria-hidden="true" />
              Pasar a traspaso
            </Button>
          )}
        </div>
      )}

      {isExchange && (
        <AmountField
          label={`Llega en ${target.currency}`}
          hint="Propuesto con el tipo de cambio del día. Corrígelo con lo que llegó en realidad."
          value={receivedText}
          onChange={(event) => setReceived(event.target.value)}
        />
      )}

      <DateField label="Fecha" value={date} onChange={setDate} shortcuts />

      <TextField
        label="Descripción (opcional)"
        placeholder="Ej. Café con Ana"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      {showDetails ? (
        <>
          <TextField
            label="Nota"
            placeholder="Ej. Ana me debe la mitad"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="flex min-w-0 flex-col gap-2">
            <TextField
              label="Etiquetas"
              hint="Sepáralas con comas. Después puedes buscarlas en Movimientos."
              placeholder="Ej. viaje, regalo"
              autoCapitalize="none"
              value={tagsText}
              onChange={(event) => setTagsText(event.target.value)}
            />
            {suggestedTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestedTags.map((tag) => (
                  <Chip key={tag} selected={tags.includes(tag)} onClick={() => setTagsText(toggleTag(tagsText, tag))}>
                    {tag}
                  </Chip>
                ))}
              </div>
            )}
          </div>
          <ReceiptField receipt={receipt} onChange={setReceipt} />
        </>
      ) : (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => setShowDetails(true)}>
          Agregar nota, etiquetas o foto
        </Button>
      )}
    </FormSheet>
  )
}
