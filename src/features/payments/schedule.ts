import { addDays } from '../../lib/dates'
import type { Debt } from '../debts/types'
import type { Subscription, SubscriptionFrequency } from '../subscriptions/types'
import { monthsLater, paymentDay } from './paymentDay'

// Un pago que se repite: una suscripción activa, la mensualidad de una deuda o el pago
// de una tarjeta (ver cards.ts).
export interface ScheduledPayment {
  id: string
  name: string
  currency: string | undefined
  date: string // el siguiente que toca pagar
  day: number // día del mes en que se paga, aunque `date` venga recortada
  frequency: SubscriptionFrequency
  times: number | null // cuántos pagos faltan; null si no tiene fin
  amountAt: (index: number) => number // monto de cada pago; 0 es el de `date`
  approximate?: boolean
  to: string // pantalla donde se registra el pago
}

export interface PaymentDate {
  key: string
  payment: ScheduledPayment
  date: string
  amount: number
}

export function scheduledPayments(subscriptions: Subscription[], debts: Debt[]): ScheduledPayment[] {
  return [
    ...subscriptions
      .filter((subscription) => subscription.active)
      .map((subscription) => ({
        id: subscription.id,
        name: subscription.name,
        currency: subscription.currency,
        date: subscription.next_payment_date,
        day: paymentDay(subscription.next_payment_date, subscription.payment_day),
        frequency: subscription.frequency,
        times: null,
        amountAt: () => subscription.amount,
        to: '/suscripciones',
      })),
    ...debts
      .filter((debt) => debt.active && debt.remaining_balance > 0)
      .map((debt) => {
        const times = Math.ceil(debt.remaining_balance / debt.monthly_payment)
        // El último pago suele ser menor.
        const last = Math.round((debt.remaining_balance - debt.monthly_payment * (times - 1)) * 100) / 100
        return {
          id: debt.id,
          name: debt.name,
          currency: debt.account_currency,
          date: debt.next_due_date,
          day: paymentDay(debt.next_due_date, debt.payment_day),
          frequency: 'mensual' as const,
          times,
          amountAt: (index: number) => (index + 1 === times ? last : debt.monthly_payment),
          to: '/deudas',
        }
      }),
  ]
}

// Se cuenta siempre desde la primera fecha: un pago del 31 cae el 28 en febrero,
// pero en marzo vuelve al 31.
function dateAt(payment: ScheduledPayment, index: number): string {
  switch (payment.frequency) {
    case 'semanal':
      return addDays(payment.date, 7 * index)
    case 'quincenal':
      return addDays(payment.date, 14 * index)
    case 'mensual':
      return monthsLater(payment.date, index, payment.day)
    case 'anual':
      return monthsLater(payment.date, 12 * index, payment.day)
  }
}

// Todas las fechas de pago entre `start` y `end`, en orden. Una tarjeta sin nada que
// pagar en un mes no aparece.
export function paymentDates(payments: ScheduledPayment[], start: string, end: string): PaymentDate[] {
  const dates: PaymentDate[] = []
  for (const payment of payments) {
    for (let index = 0; payment.times === null || index < payment.times; index++) {
      const date = dateAt(payment, index)
      if (date > end) break
      if (date < start) continue
      const amount = payment.amountAt(index)
      if (amount > 0) dates.push({ key: `${payment.id}-${date}`, payment, date, amount })
    }
  }
  return dates.sort((a, b) => a.date.localeCompare(b.date))
}
