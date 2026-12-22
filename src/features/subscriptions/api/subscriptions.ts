import { supabase } from '../../../lib/supabase'
import type { Subscription, SubscriptionInput } from '../types'
import { today } from '../../../lib/dates'
import { advanceDate } from '../dateUtils'
import { getExchangeRate } from '../../../lib/exchangeRate'
import { formatCurrency } from '../../../lib/format'

const SELECT_WITH_JOINS = `*, account:accounts(name, currency), category:categories(name, color)`

function mapRow(row: any): Subscription {
  return {
    ...row,
    account_name: row.account?.name,
    account_currency: row.account?.currency,
    category_name: row.category?.name ?? null,
    category_color: row.category?.color ?? null,
  }
}

export async function listSubscriptions(): Promise<Subscription[]> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select(SELECT_WITH_JOINS)
    .order('next_payment_date', { ascending: true })

  if (error) throw error
  return (data ?? []).map(mapRow)
}

export async function createSubscription(input: SubscriptionInput): Promise<Subscription> {
  const { data, error } = await supabase.from('subscriptions').insert(input).select(SELECT_WITH_JOINS).single()

  if (error) throw error
  return mapRow(data)
}

export async function updateSubscription(id: string, input: SubscriptionInput): Promise<Subscription> {
  const { data, error } = await supabase
    .from('subscriptions')
    .update(input)
    .eq('id', id)
    .select(SELECT_WITH_JOINS)
    .single()

  if (error) throw error
  return mapRow(data)
}

export async function deleteSubscription(id: string): Promise<void> {
  const { error } = await supabase.from('subscriptions').delete().eq('id', id)
  if (error) throw error
}

export async function toggleSubscriptionActive(subscription: Subscription): Promise<Subscription> {
  const { data, error } = await supabase
    .from('subscriptions')
    .update({ active: !subscription.active })
    .eq('id', subscription.id)
    .select(SELECT_WITH_JOINS)
    .single()

  if (error) throw error
  return mapRow(data)
}

// Marca la suscripción como pagada: si su moneda es distinta a la de la cuenta
// con la que se paga, convierte al tipo de cambio del día antes de crear
// el movimiento — así el saldo de la cuenta nunca queda mal calculado.
// El gasto y la siguiente fecha se guardan juntos en una función de la base.
export async function markSubscriptionAsPaid(subscription: Subscription): Promise<void> {
  const accountCurrency = subscription.account_currency ?? subscription.currency
  let amountToCharge = subscription.amount
  let description = subscription.name

  if (subscription.currency !== accountCurrency) {
    const rate = await getExchangeRate(subscription.currency, accountCurrency)
    amountToCharge = Math.round(subscription.amount * rate * 100) / 100
    description = `${subscription.name} (convertido de ${formatCurrency(subscription.amount, subscription.currency)})`
  }

  const { error } = await supabase.rpc('pay_subscription', {
    p_subscription_id: subscription.id,
    p_due_date: subscription.next_payment_date,
    p_next_date: advanceDate(subscription.next_payment_date, subscription.frequency, subscription.payment_day),
    p_amount: amountToCharge,
    p_description: description,
    p_date: today(),
  })
  if (error) throw error
}
