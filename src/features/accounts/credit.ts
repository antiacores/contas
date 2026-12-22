import { formatShortDate } from '../../lib/dates'
import { formatCurrency, formatRounded } from '../../lib/format'
import type { CardSchedule } from '../payments/cards'

// Con intereses y comisiones, el banco puede dejarte debiendo más que tu límite. Es un
// caso normal: se avisa, pero nunca impide guardar.
export function creditStatus(available: number, currency: string): string {
  return available < 0
    ? `Pasas tu límite por ${formatCurrency(-available, currency)}`
    : `Disponible ${formatCurrency(available, currency)}`
}

export function cardPaymentSummary({ next, mismatch }: CardSchedule, currency: string): string {
  const due = formatShortDate(next.due)
  if (mismatch) return `Pago ${due} · revisa su saldo`
  return next.amount > 0
    ? `Pagarás cerca de ${formatRounded(next.amount, currency)} el ${due}`
    : `Nada que pagar el ${due}`
}
