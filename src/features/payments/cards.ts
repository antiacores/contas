import { addDays, addMonths } from '../../lib/dates'
import type { Account } from '../accounts/types'
import type { Debt } from '../debts/types'
import { signedAmount } from '../movements/amounts'
import type { Movement } from '../movements/types'
import { paymentDates, scheduledPayments, type ScheduledPayment } from './schedule'

// El siguiente pago de una tarjeta, con lo registrado hasta hoy.
export interface CardPayment {
  cutoff: string
  due: string
  amount: number
  debts: string[] // compras a meses cuya mensualidad entra en este pago
}

export interface CardSchedule {
  id: string
  next: CardPayment
  // La tarjeta debe menos que sus compras a meses: falta sumarlas o hay un pago sin
  // marcar en Deudas. Con esos datos no se puede calcular.
  mismatch: boolean
  settled: string | null // fecha del pago que se marcó como hecho y aún no pasa
  canSettle: boolean // hay algo que pagar en la fecha que sigue
  payment: ScheduledPayment
}

type CardDays = { cutoff_day: number; due_day: number }

export function hasCardDays(account: Account): account is Account & CardDays {
  return account.type === 'credito' && Boolean(account.cutoff_day && account.due_day)
}

// El pago que toca hoy o después, y el corte al que corresponde. El día de pago es
// siempre el primero que llega después del corte.
export function cardDates({ cutoff_day, due_day }: CardDays, now: string): { cutoff: string; due: string } {
  const thisMonth = addMonths(now, 0, due_day)
  const due = thisMonth >= now ? thisMonth : addMonths(now, 1, due_day)
  return { due, cutoff: addMonths(due, due_day > cutoff_day ? 0 : -1, cutoff_day) }
}

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0)

// Cuánto tocará pagar para no generar intereses: lo que se debe, sin lo que se compró
// después del corte ni las mensualidades que todavía no llegan. No adivina intereses.
//
// `movements` debe incluir todo lo que haya desde el primer corte de `cardDates`.
export function cardSchedule(
  card: Account & CardDays,
  debts: Debt[],
  movements: Movement[],
  now: string,
): CardSchedule {
  // Si ya se dio por hecho el pago que sigue, se cuenta desde el siguiente. Lo que no se
  // cubrió se suma ahí, porque sigue en lo que debe la tarjeta.
  const upcoming = cardDates(card, now)
  const isSettled = Boolean(card.paid_through && card.paid_through >= upcoming.due)
  const first = isSettled ? cardDates(card, addDays(upcoming.due, 1)) : upcoming
  const cutoffAt = (index: number) => addMonths(first.cutoff, index, card.cutoff_day)
  const dueAt = (index: number) => addMonths(first.due, index, card.due_day)

  const installments = scheduledPayments(
    [],
    debts.filter((debt) => debt.card_id === card.id),
  )
  const deferred = sum(
    debts.filter((debt) => installments.some(({ id }) => id === debt.id)).map((debt) => debt.remaining_balance),
  )
  const charges = movements.filter((movement) => movement.account_id === card.id && signedAmount(movement) < 0)

  // Todo lo que habrá que haber pagado al llegar esa fecha.
  const owedBy = (index: number) => {
    const later = charges
      .filter((movement) => movement.date > cutoffAt(index))
      .map((movement) => signedAmount(movement))
    const billed = paymentDates(installments, '', dueAt(index)).map(({ amount }) => amount)
    return Math.round((-card.current_balance + sum(later) - deferred + sum(billed)) * 100) / 100
  }
  const amountAt = (index: number) => {
    const before = index === 0 ? 0 : Math.max(0, owedBy(index - 1))
    return Math.round((Math.max(0, owedBy(index)) - before) * 100) / 100
  }

  // Si el corte que ya cerró está pagado, se muestra el siguiente.
  const shown = amountAt(0) > 0 || (first.cutoff >= now && amountAt(1) === 0) ? 0 : 1
  const due = dueAt(shown)
  const previous = dueAt(shown - 1)
  const mismatch = installments.length > 0 && owedBy(1) < 0

  return {
    id: card.id,
    // Se compara con el segundo pago: haber pagado ya este mes no es un error.
    mismatch,
    settled: isSettled ? upcoming.due : null,
    canSettle: !isSettled && !mismatch && amountAt(0) > 0,
    next: {
      cutoff: cutoffAt(shown),
      due,
      amount: amountAt(shown),
      debts: installments
        .filter((debt) => paymentDates([debt], '', due).some(({ date }) => shown === 0 || date > previous))
        .map(({ name }) => name),
    },
    payment: {
      id: card.id,
      name: card.name,
      currency: card.currency,
      date: first.due,
      day: card.due_day,
      frequency: 'mensual',
      times: null,
      amountAt,
      approximate: true,
      to: `/cuentas?tarjeta=${card.id}`,
    },
  }
}

// Las mensualidades que ya cuenta su tarjeta no se repiten aparte.
export function withCards(payments: ScheduledPayment[], cards: CardSchedule[], debts: Debt[]): ScheduledPayment[] {
  const counted = cards.filter((card) => !card.mismatch)
  const covered = new Set(
    debts.filter((debt) => counted.some((card) => card.id === debt.card_id)).map((debt) => debt.id),
  )
  return [...payments.filter((payment) => !covered.has(payment.id)), ...counted.map((card) => card.payment)]
}
