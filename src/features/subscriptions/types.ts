export type SubscriptionFrequency = 'semanal' | 'quincenal' | 'mensual' | 'anual'

export interface Subscription {
  id: string
  user_id: string
  name: string
  amount: number
  currency: string // moneda en la que el servicio realmente cobra (ej. USD para Claude)
  frequency: SubscriptionFrequency
  next_payment_date: string
  payment_day: number | null // ver features/payments/paymentDay.ts
  account_id: string
  category_id: string | null
  color: string
  active: boolean
  created_at: string
  // Enriquecidos vía join, solo lectura:
  account_name?: string
  account_currency?: string
  category_name?: string | null
  category_color?: string | null
}

export type SubscriptionInput = Pick<
  Subscription,
  | 'name'
  | 'amount'
  | 'currency'
  | 'frequency'
  | 'next_payment_date'
  | 'payment_day'
  | 'account_id'
  | 'category_id'
  | 'color'
  | 'active'
>

export const FREQUENCY_LABELS: Record<SubscriptionFrequency, string> = {
  semanal: 'Semanal',
  quincenal: 'Quincenal',
  mensual: 'Mensual',
  anual: 'Anual',
}
