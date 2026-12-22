import { useEffect, useState } from 'react'
import { Repeat } from 'lucide-react'
import { BrandBadge } from '../../../components/BrandBadge'
import { AmountField, DateField, Segmented, SelectField, TextField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { dayOfMonth, today } from '../../../lib/dates'
import { FormError } from '../../../lib/FormError'
import { amountToInput, parseAmount } from '../../../lib/format'
import { CURRENCY_LABELS, type Currency } from '../../../lib/settings/types'
import { useSettings } from '../../../lib/settings/useSettings'
import type { Account } from '../../accounts/types'
import type { Category } from '../../categories/types'
import { createSubscription, deleteSubscription, updateSubscription } from '../api/subscriptions'
import { serviceLogo, SUBSCRIPTION_SERVICES } from '../services'
import { FREQUENCY_LABELS, type Subscription, type SubscriptionFrequency } from '../types'

const DEFAULT_COLOR = '#8A9AA5'

// Logo del servicio que se está escribiendo. Espera a que termine de escribir para no
// pedir uno por cada letra.
function ServiceLogo({ name }: { name: string }) {
  const [settled, setSettled] = useState(name)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(name), 600)
    return () => clearTimeout(timer)
  }, [name])
  if (!name.trim()) {
    return (
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted">
        <Repeat size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
    )
  }
  return <BrandBadge name={name} logo={serviceLogo(settled)} size={48} />
}

interface SubscriptionSheetProps {
  subscription: Subscription | null
  accounts: Account[]
  categories: Category[]
  onClose: () => void
}

export function SubscriptionSheet({ subscription, accounts, categories, onClose }: SubscriptionSheetProps) {
  const { settings } = useSettings()
  const [name, setName] = useState(subscription?.name ?? '')
  const [amount, setAmount] = useState(subscription ? amountToInput(subscription.amount) : '')
  const [currency, setCurrency] = useState(subscription?.currency ?? settings.currency)
  const [frequency, setFrequency] = useState<SubscriptionFrequency>(subscription?.frequency ?? 'mensual')
  const [nextPayment, setNextPayment] = useState(subscription?.next_payment_date ?? today())
  const [accountId, setAccountId] = useState(subscription?.account_id ?? accounts[0]?.id ?? '')
  const [categoryId, setCategoryId] = useState(subscription?.category_id ?? '')
  const [active, setActive] = useState(subscription?.active ?? true)

  const account = accounts.find((item) => item.id === accountId)

  async function handleSubmit() {
    if (!name.trim()) throw new FormError('Escribe el nombre del servicio.')
    const parsed = parseAmount(amount)
    if (!parsed) throw new FormError('Escribe un monto mayor a cero.')
    if (!nextPayment) throw new FormError('Elige la fecha del próximo pago.')
    const sameDate = subscription?.next_payment_date === nextPayment && subscription.frequency === frequency
    const input = {
      name: name.trim(),
      amount: parsed,
      currency,
      frequency,
      next_payment_date: nextPayment,
      payment_day: sameDate ? subscription.payment_day : dayOfMonth(nextPayment),
      account_id: accountId,
      category_id: categoryId || null,
      color: subscription?.color ?? DEFAULT_COLOR,
      active,
    }
    if (subscription) await updateSubscription(subscription.id, input)
    else await createSubscription(input)
  }

  return (
    <FormSheet
      title={subscription ? subscription.name : 'Nueva suscripción'}
      submitLabel={subscription ? 'Guardar cambios' : 'Crear suscripción'}
      success={subscription ? 'Suscripción actualizada' : 'Suscripción creada'}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        subscription
          ? {
              question: `¿Eliminar "${subscription.name}"? Los pagos que ya registraste no se borran.`,
              success: 'Suscripción eliminada',
              action: () => deleteSubscription(subscription.id),
            }
          : undefined
      }
    >
      {subscription && (
        <Segmented
          label="Estado"
          value={active ? 'activa' : 'pausada'}
          options={[
            { value: 'activa', label: 'Activa' },
            { value: 'pausada', label: 'En pausa' },
          ]}
          onChange={(value) => setActive(value === 'activa')}
        />
      )}

      <div className="flex items-end gap-3">
        <ServiceLogo name={name} />
        <div className="min-w-0 flex-1">
          <TextField
            label="Servicio"
            placeholder="Ej. Netflix"
            list="servicios-conocidos"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      </div>
      <datalist id="servicios-conocidos">
        {SUBSCRIPTION_SERVICES.map((service) => (
          <option key={service.name} value={service.name} />
        ))}
      </datalist>

      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <AmountField label="Monto" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <SelectField label="Moneda" value={currency} onChange={(event) => setCurrency(event.target.value)}>
          {(Object.keys(CURRENCY_LABELS) as Currency[]).map((code) => (
            <option key={code}>{code}</option>
          ))}
        </SelectField>
      </div>
      {account && currency !== account.currency && (
        <p className="-mt-3 text-[13px] text-muted">
          Al pagarla se convierte a {account.currency} con el tipo de cambio del día.
        </p>
      )}

      <SelectField
        label="Se paga"
        value={frequency}
        onChange={(event) => setFrequency(event.target.value as SubscriptionFrequency)}
      >
        {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <DateField label="Próximo pago" value={nextPayment} onChange={setNextPayment} />

      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Cuenta" value={accountId} onChange={(event) => setAccountId(event.target.value)}>
          {accounts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Categoría" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">Ninguna</option>
          {categories
            .filter((category) => category.type === 'gasto')
            .map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
        </SelectField>
      </div>
    </FormSheet>
  )
}
