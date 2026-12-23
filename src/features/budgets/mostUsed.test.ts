import { expect, it } from 'vitest'
import { mostUsed } from './mostUsed'
import type { BudgetWithProgress } from './types'

const budget = (id: string, movementCount: number, spent: number): BudgetWithProgress => ({
  id,
  user_id: 'ana',
  category_id: id,
  amount: 1000,
  created_at: '2026-12-01',
  movementCount,
  spent,
  target: 1000,
})

const ids = (budgets: BudgetWithProgress[], limit = 3) => mostUsed(budgets, limit).map(({ id }) => id)

it('pone primero los de más movimientos, aunque lleven menos gastado', () => {
  expect(ids([budget('renta', 1, 1000), budget('café', 9, 300), budget('súper', 4, 800)])).toEqual([
    'café',
    'súper',
    'renta',
  ])
})

it('si empatan, primero el más cerca de su límite', () => {
  expect(ids([budget('ropa', 2, 100), budget('gasolina', 2, 900)])).toEqual(['gasolina', 'ropa'])
})

it('muestra solo los que caben y no cambia la lista original', () => {
  const budgets = [budget('ropa', 0, 0), budget('café', 2, 50), budget('súper', 5, 50)]
  expect(ids(budgets, 2)).toEqual(['súper', 'café'])
  expect(budgets.map(({ id }) => id)).toEqual(['ropa', 'café', 'súper'])
})
