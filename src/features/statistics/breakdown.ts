import { MONTH_NAMES } from '../../lib/dates'
import { isIncome } from '../movements/amounts'
import type { Movement } from '../movements/types'

type Convert = (amount: number, currency: string | null | undefined) => number

export interface CategoryTotal {
  id: string
  name: string
  total: number
  share: number // 0 a 1, respecto al total de gastos
}

export function expensesByCategory(movements: Movement[], convert: Convert): CategoryTotal[] {
  const totals = new Map<string, { name: string; total: number }>()
  let sum = 0
  for (const movement of movements) {
    if (movement.type !== 'gasto') continue
    const amount = convert(movement.amount, movement.account_currency)
    const id = movement.category_id ?? 'sin-categoria'
    const entry = totals.get(id) ?? { name: movement.category_name ?? 'Sin categoría', total: 0 }
    entry.total += amount
    totals.set(id, entry)
    sum += amount
  }
  return Array.from(totals, ([id, entry]) => ({ id, ...entry, share: sum ? entry.total / sum : 0 })).sort(
    (a, b) => b.total - a.total,
  )
}

export interface MonthlyTotal {
  label: string
  income: number
  expenses: number
}

export function monthlyTotals(movements: Movement[], convert: Convert, months = 6, now = new Date()): MonthlyTotal[] {
  const buckets = new Map<string, MonthlyTotal>()
  for (let offset = months - 1; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    buckets.set(key, { label: MONTH_NAMES[date.getMonth()], income: 0, expenses: 0 })
  }
  for (const movement of movements) {
    const bucket = buckets.get(movement.date.slice(0, 7))
    if (!bucket) continue
    const amount = convert(movement.amount, movement.account_currency)
    if (isIncome(movement)) bucket.income += amount
    if (movement.type === 'gasto') bucket.expenses += amount
  }
  return Array.from(buckets.values())
}
