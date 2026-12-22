import { addDays, today } from '../../lib/dates'
import { paymentDates, type PaymentDate, type ScheduledPayment } from './schedule'

// Lo vencido y lo que toca pagar en los próximos `days` días, de lo más urgente a
// lo más lejano. De cada pago, solo el siguiente.
export function upcomingPayments(payments: ScheduledPayment[], days = 14): PaymentDate[] {
  return paymentDates(payments, '', addDays(today(), days)).filter(({ payment, date }) => payment.date === date)
}
