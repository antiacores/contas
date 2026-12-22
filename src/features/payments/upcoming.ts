import { daysUntil } from '../../lib/dates'
import type { Debt } from '../debts/types'
import type { Subscription } from '../subscriptions/types'
import { scheduledPayments, type ScheduledPayment } from './schedule'

// Lo vencido y lo que toca pagar en los próximos `days` días, de lo más urgente a
// lo más lejano.
export function upcomingPayments(subscriptions: Subscription[], debts: Debt[], days = 14): ScheduledPayment[] {
  return scheduledPayments(subscriptions, debts)
    .filter((payment) => daysUntil(payment.date) <= days)
    .sort((a, b) => a.date.localeCompare(b.date))
}
