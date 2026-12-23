import { describe, expect, it } from 'vitest'
import type { Account } from '../accounts/types'
import type { Debt } from '../debts/types'
import type { Movement } from '../movements/types'
import { cardDates, cardSchedule, hasCardDays, withCards } from './cards'
import { buildReminders } from './reminders'
import { paymentDates, scheduledPayments } from './schedule'

const NOW = '2026-12-22' // el corte del 16 ya cerró; se paga el 26

function schedule(
  owed: number,
  debts: Debt[] = [],
  movements: Movement[] = [],
  now = NOW,
  paid_through: string | null = null,
) {
  const card = { id: 'nu', name: 'Nu', type: 'credito', currency: 'MXN', cutoff_day: 16, due_day: 26, paid_through }
  const account = { ...card, current_balance: -owed } as Account
  if (!hasCardDays(account)) throw new Error('faltan los días')
  return cardSchedule(account, debts, movements, now)
}

// 10 mensualidades de 1,000 que faltan por pagar.
const watch = (extra: Partial<Debt> = {}) =>
  ({
    id: 'watch',
    name: 'Apple Watch',
    card_id: 'nu',
    monthly_payment: 1000,
    remaining_balance: 10000,
    next_due_date: '2026-12-26',
    active: true,
    ...extra,
  }) as Debt

const movement = (type: Movement['type'], amount: number, date: string) =>
  ({ account_id: 'nu', transfer_account_id: null, type, amount, date }) as Movement

describe('fechas de una tarjeta', () => {
  it('el pago es el primero que llega después del corte', () => {
    expect(cardDates({ cutoff_day: 16, due_day: 26 }, '2026-12-22')).toEqual({
      cutoff: '2026-12-16',
      due: '2026-12-26',
    })
    expect(cardDates({ cutoff_day: 16, due_day: 26 }, '2026-12-27')).toEqual({
      cutoff: '2027-01-16',
      due: '2027-01-26',
    })
    expect(cardDates({ cutoff_day: 20, due_day: 10 }, '2026-12-22')).toEqual({
      cutoff: '2026-12-20',
      due: '2027-01-10',
    })
  })

  it('en un mes corto usa el último día', () => {
    expect(cardDates({ cutoff_day: 31, due_day: 20 }, '2027-03-01')).toEqual({
      cutoff: '2027-02-28',
      due: '2027-03-20',
    })
    expect(cardDates({ cutoff_day: 10, due_day: 30 }, '2027-02-11').due).toBe('2027-02-28')
  })
})

describe('aproximado de una tarjeta', () => {
  it('lo comprado después del corte se paga hasta el siguiente mes', () => {
    const { next, payment } = schedule(3500, [], [movement('gasto', 500, '2026-12-17')])
    expect(next).toMatchObject({ cutoff: '2026-12-16', due: '2026-12-26', amount: 3000 })
    expect(payment.amountAt(1)).toBe(500)
    expect(payment.amountAt(2)).toBe(0)
  })

  it('lo comprado el día del corte entra en ese corte', () => {
    expect(schedule(500, [], [movement('gasto', 500, '2026-12-16')]).next.amount).toBe(500)
  })

  it('de una compra a meses cuenta solo la mensualidad', () => {
    const { next, payment } = schedule(13000, [watch()])
    expect(next).toMatchObject({ amount: 4000, debts: ['Apple Watch'] })
    expect([1, 9, 10].map(payment.amountAt)).toEqual([1000, 1000, 0])
  })

  it('después de pagar toda la tarjeta muestra el siguiente mes, se marque o no la mensualidad', () => {
    const paid = watch({ remaining_balance: 9000, next_due_date: '2027-01-26' })
    for (const debt of [watch(), paid]) {
      const { next, mismatch } = schedule(9000, [debt])
      expect(next).toMatchObject({ due: '2027-01-26', amount: 1000, debts: ['Apple Watch'] })
      expect(mismatch).toBe(false)
    }
  })

  it('un pago parcial baja lo que falta de ese corte', () => {
    expect(schedule(2000, [], []).next).toMatchObject({ due: '2026-12-26', amount: 2000 })
  })

  it('lo que no se pagó a tiempo pasa al siguiente pago', () => {
    expect(schedule(3000, [], [], '2026-12-27').next).toMatchObject({ due: '2027-01-26', amount: 3000 })
  })

  it('marcada como pagada, lo que faltó se suma al siguiente pago', () => {
    // Debía 4,000 en este corte (con 1,000 del reloj) y abonó 1,500.
    const { next, payment, settled, canSettle } = schedule(11500, [watch()], [], NOW, '2026-12-26')
    expect(settled).toBe('2026-12-26')
    expect(canSettle).toBe(false)
    expect(next).toMatchObject({ cutoff: '2027-01-16', due: '2027-01-26', amount: 3500 })
    expect(payment.date).toBe('2027-01-26')
  })

  it('la marca vale solo para ese pago', () => {
    const { next, settled, canSettle } = schedule(2500, [], [], '2026-12-27', '2026-12-26')
    expect(settled).toBeNull()
    expect(canSettle).toBe(true)
    expect(next).toMatchObject({ due: '2027-01-26', amount: 2500 })
  })

  it('sin deuda no hay nada que pagar', () => {
    expect(schedule(0).next).toMatchObject({ due: '2027-01-26', amount: 0 })
    expect(schedule(-200).next.amount).toBe(0)
  })

  it('avisa si la compra a meses no está en el saldo, y no la esconde', () => {
    const debts = [watch()]
    const card = schedule(500, debts)
    expect(card.mismatch).toBe(true)
    expect(withCards(scheduledPayments([], debts), [card], debts).map(({ name }) => name)).toEqual(['Apple Watch'])
  })
})

it('en el calendario, la mensualidad va dentro del pago de la tarjeta', () => {
  const debts = [watch(), watch({ id: 'otra', name: 'Préstamo', card_id: null })]
  const payments = withCards(scheduledPayments([], debts), [schedule(13000, debts)], debts)
  expect(
    paymentDates(payments, '2026-12-01', '2026-12-31').map(({ payment, amount }) => [payment.name, amount]),
  ).toEqual([
    ['Préstamo', 1000],
    ['Nu', 4000],
  ])
})

it('el recordatorio de una tarjeta se repite cada mes y no lleva un monto fijo', () => {
  const file = buildReminders([schedule(3000).payment], '1')
  expect(file).toContain('DTSTART;VALUE=DATE:20261226')
  expect(file).toContain('RRULE:FREQ=MONTHLY\r\n')
  expect(file).toContain('DESCRIPTION:Revisa en Contas cuánto toca este mes.')
})
