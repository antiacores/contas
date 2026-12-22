import { expect, it } from 'vitest'
import type { Account } from '../accounts/types'
import { calculateNetWorth } from '../dashboard/netWorth'
import type { Goal, GoalContribution } from '../goals/types'
import type { Movement } from '../movements/types'
import { buildNetWorthHistory } from './netWorthHistory'

const convert = (amount: number, currency: string | null | undefined) => (currency === 'USD' ? amount * 20 : amount)

const accounts = [
  { id: 'nomina', type: 'nomina', currency: 'MXN', initial_balance: 1000, current_balance: 1200 },
  { id: 'dolares', type: 'inversion', currency: 'USD', initial_balance: 10, current_balance: 10 },
  { id: 'tarjeta', type: 'credito', currency: 'MXN', initial_balance: 0, current_balance: -300 },
] as Account[]

const movements = [
  { type: 'ingreso', account_id: 'nomina', amount: 500, date: '2026-11-10' },
  { type: 'gasto', account_id: 'tarjeta', amount: 300, date: '2026-12-05' },
] as Movement[]

const contributions = [{ account_id: 'nomina', amount: 300, date: '2026-12-01' }] as GoalContribution[]

it('apartar dinero en un ahorro no reduce el patrimonio', () => {
  const netWorth = calculateNetWorth(accounts, [{ current_amount: 300 } as Goal], convert)
  expect(netWorth).toEqual({ available: 1400, saved: 300, owed: 300, total: 1400 })
})

it('reconstruye cada cierre de mes y el actual coincide con el patrimonio de hoy', () => {
  const history = buildNetWorthHistory(accounts, movements, contributions, convert, 3, new Date(2026, 11, 21))
  expect(history).toEqual([
    { label: 'Octubre', total: 1200 },
    { label: 'Noviembre', total: 1700 },
    { label: 'Diciembre', total: 1400 },
  ])
})
