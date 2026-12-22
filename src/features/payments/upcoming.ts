import { daysUntil } from '../../lib/dates'
import type { Debt } from '../debts/types'
import type { Subscription } from '../subscriptions/types'

export interface UpcomingPayment {
  id: string
  name: string
  amount: number
  currency: string | undefined
  date: string
  to: string // pantalla donde se registra el pago
}

// Junta suscripciones y deudas en una sola lista: lo vencido y lo que toca
// pagar en los próximos `days` días, de lo más urgente a lo más lejano.
export function upcomingPayments(subscriptions: Subscription[], debts: Debt[], days = 14): UpcomingPayment[] {
  const payments: UpcomingPayment[] = [
    ...subscriptions
      .filter((subscription) => subscription.active)
      .map((subscription) => ({
        id: subscription.id,
        name: subscription.name,
        amount: subscription.amount,
        currency: subscription.currency,
        date: subscription.next_payment_date,
        to: '/suscripciones',
      })),
    ...debts
      .filter((debt) => debt.active && debt.remaining_balance > 0)
      .map((debt) => ({
        id: debt.id,
        name: debt.name,
        amount: Math.min(debt.monthly_payment, debt.remaining_balance),
        currency: debt.account_currency,
        date: debt.next_due_date,
        to: '/deudas',
      })),
  ]
  return payments.filter((payment) => daysUntil(payment.date) <= days).sort((a, b) => a.date.localeCompare(b.date))
}
