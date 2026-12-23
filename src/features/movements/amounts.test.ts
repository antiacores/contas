import { describe, expect, it } from 'vitest'
import { monthlyTotals } from '../statistics/breakdown'
import { cashFlow, groupByDay, movementTitle, searchMovements, signedAmount } from './amounts'
import type { Movement } from './types'

function movement(data: Partial<Movement>): Movement {
  return {
    id: 'm',
    user_id: 'u',
    account_id: 'nomina',
    transfer_account_id: null,
    category_id: null,
    subscription_id: null,
    debt_id: null,
    type: 'gasto',
    description: null,
    amount: 100,
    transfer_amount: null,
    note: null,
    tags: [],
    receipt_path: null,
    date: '2026-12-21',
    created_at: '',
    account_currency: 'MXN',
    ...data,
  }
}

const convert = (amount: number, currency: string | null | undefined) => (currency === 'USD' ? amount * 20 : amount)

describe('signedAmount', () => {
  it('una transferencia suma en la cuenta que recibe y resta en la que envía', () => {
    const transfer = movement({ type: 'transferencia', transfer_account_id: 'ahorro' })
    expect(signedAmount(transfer, 'ahorro')).toBe(100)
    expect(signedAmount(transfer, 'nomina')).toBe(-100)
  })

  it('entre monedas, cada cuenta ve lo suyo', () => {
    const exchange = movement({ type: 'transferencia', transfer_account_id: 'usd', amount: 1820, transfer_amount: 100 })
    expect(signedAmount(exchange, 'usd')).toBe(100)
    expect(signedAmount(exchange, 'nomina')).toBe(-1820)
  })

  it('un ajuste conserva su signo', () => {
    expect(signedAmount(movement({ type: 'ajuste', amount: -50 }))).toBe(-50)
  })
})

describe('cashFlow', () => {
  it('convierte monedas e ignora transferencias y ajustes', () => {
    const flow = cashFlow(
      [
        movement({ type: 'ingreso', amount: 1000 }),
        movement({ type: 'gasto', amount: 10, account_currency: 'USD' }),
        movement({ type: 'transferencia', amount: 999 }),
        movement({ type: 'ajuste', amount: 999 }),
      ],
      convert,
    )
    expect(flow).toEqual({ income: 1000, expenses: 200, net: 800 })
  })
})

describe('abonos a una tarjeta', () => {
  const payment = movement({ type: 'ingreso', amount: 1500, account_type: 'credito' })
  const salary = movement({ type: 'ingreso', amount: 1000, account_type: 'nomina' })

  it('no cuentan como ingreso', () => {
    expect(cashFlow([payment, salary], convert)).toEqual({ income: 1000, expenses: 0, net: 1000 })
    const [month] = monthlyTotals([payment, salary], convert, 1, new Date(2026, 11, 21))
    expect(month.income).toBe(1000)
  })

  it('siguen bajando lo que se debe', () => expect(signedAmount(payment)).toBe(1500))

  it('se llaman abono si no tienen descripción', () => {
    expect(movementTitle(payment)).toBe('Abono a tarjeta')
    expect(movementTitle(salary)).toBe('Ingreso')
  })
})

describe('searchMovements', () => {
  const list = [
    movement({
      id: 'cena',
      description: 'Cena con amigas',
      category_name: 'Restaurantes',
      amount: 1070,
      note: 'Cumpleaños de Eva',
      tags: ['regalo'],
    }),
    movement({ id: 'quincena', description: 'Quincena', category_name: 'Nómina', type: 'ingreso', amount: 24500 }),
  ]
  const ids = (text: string) => searchMovements(list, text).map((item) => item.id)

  it('ignora acentos y mayúsculas', () => expect(ids('NOMINA')).toEqual(['quincena']))
  it('busca desde el inicio de la palabra', () => expect(ids('cena')).toEqual(['cena']))
  it('combina palabras de distintos campos', () => expect(ids('amigas rest')).toEqual(['cena']))
  it('encuentra por nota y por etiqueta', () => {
    expect(ids('eva')).toEqual(['cena'])
    expect(ids('#regalo')).toEqual(['cena'])
  })
  it('encuentra por monto', () => expect(ids('$1,070')).toEqual(['cena']))
})

describe('groupByDay', () => {
  it('junta los movimientos del mismo día', () => {
    const days = groupByDay([movement({}), movement({}), movement({ date: '2026-12-20' })])
    expect(days.map((day) => [day.date, day.movements.length])).toEqual([
      ['2026-12-21', 2],
      ['2026-12-20', 1],
    ])
  })
})
