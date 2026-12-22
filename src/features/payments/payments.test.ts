import { describe, expect, it } from 'vitest'
import type { Debt } from '../debts/types'
import type { Subscription } from '../subscriptions/types'
import { advanceDate } from '../subscriptions/dateUtils'
import { buildReminders } from './reminders'
import { paymentDates, scheduledPayments } from './schedule'

const subscription = (extra: Partial<Subscription> = {}) =>
  ({
    id: 's1',
    name: 'Netflix',
    amount: 249,
    currency: 'MXN',
    frequency: 'mensual',
    next_payment_date: '2027-01-31',
    active: true,
    ...extra,
  }) as Subscription

const debt = (extra: Partial<Debt> = {}) =>
  ({
    id: 'd1',
    name: 'Celular',
    monthly_payment: 500,
    remaining_balance: 1200,
    next_due_date: '2026-12-30',
    account_currency: 'MXN',
    active: true,
    ...extra,
  }) as Debt

const dates = (subscriptions: Subscription[], debts: Debt[], start: string, end: string) =>
  paymentDates(scheduledPayments(subscriptions, debts), start, end).map(({ date, amount }) => [date, amount])

describe('fechas de pago', () => {
  it('un pago del día 31 regresa al 31 después de febrero', () => {
    expect(dates([subscription()], [], '2027-02-01', '2027-03-31')).toEqual([
      ['2027-02-28', 249],
      ['2027-03-31', 249],
    ])
  })

  it('recuerda el día 31 aunque la fecha guardada sea del 28 de febrero', () => {
    const cut = subscription({ next_payment_date: '2027-02-28', payment_day: 31 })
    expect(dates([cut], [], '2027-03-01', '2027-04-30').map(([date]) => date)).toEqual(['2027-03-31', '2027-04-30'])
    expect(advanceDate('2027-02-28', 'mensual', 31)).toBe('2027-03-31')
    expect(advanceDate('2027-02-28', 'mensual', null)).toBe('2027-03-28')
  })

  it('si la fecha no es fin de mes, el día guardado no cuenta', () => {
    expect(advanceDate('2027-03-15', 'mensual', 31)).toBe('2027-04-15')
  })

  it('repite por semana y por quincena', () => {
    const weekly = subscription({ frequency: 'semanal', next_payment_date: '2026-12-21' })
    const biweekly = subscription({ frequency: 'quincenal', next_payment_date: '2026-12-21' })
    expect(dates([weekly], [], '2027-01-01', '2027-01-31')).toHaveLength(4)
    expect(dates([biweekly], [], '2027-01-01', '2027-01-31').map(([date]) => date)).toEqual([
      '2027-01-04',
      '2027-01-18',
    ])
  })

  it('una deuda termina cuando se acaba de pagar, con el último pago menor', () => {
    expect(dates([], [debt()], '2026-12-01', '2027-12-31')).toEqual([
      ['2026-12-30', 500],
      ['2027-01-30', 500],
      ['2027-02-28', 200],
    ])
  })

  it('no incluye lo pausado ni lo liquidado', () => {
    expect(scheduledPayments([subscription({ active: false })], [debt({ remaining_balance: 0 })])).toEqual([])
  })
})

describe('recordatorios', () => {
  const now = new Date('2026-12-21T12:00:00-06:00')
  const build = (...payments: Parameters<typeof scheduledPayments>) =>
    buildReminders(scheduledPayments(...payments), '1', now)

  it('crea un evento de todo el día con aviso a las 9 del día anterior', () => {
    const file = build([subscription({ next_payment_date: '2026-12-31', frequency: 'anual' })], [])
    expect(file).toContain('DTSTAMP:20261221T180000Z\r\n')
    expect(file).toContain('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\nRRULE:FREQ=YEARLY\r\n')
    expect(file).toContain('TRIGGER:-PT15H\r\n')
  })

  it('no se salta los meses cortos y termina junto con la deuda', () => {
    expect(build([subscription()], [])).toContain('RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1\r\n')
    expect(build([], [debt()])).toContain('RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30;BYSETPOS=-1;COUNT=3\r\n')
  })

  it('protege los signos especiales y dobla los renglones largos', () => {
    const file = build([subscription({ name: `Luz, agua; ${'ñ'.repeat(60)}` })], [])
    expect(file).toContain('SUMMARY:Pagar Luz\\, agua\\; ñ')
    for (const line of file.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })
})
