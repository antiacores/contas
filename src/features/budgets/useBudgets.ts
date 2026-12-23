import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { useMovements } from '../movements/useMovements'
import { listBudgets } from './api/budgets'
import { getPeriodRange } from './dateRange'
import type { BudgetPeriod, BudgetWithProgress } from './types'

export function useBudgets(period: BudgetPeriod) {
  const { settings } = useSettings()
  const { start, end } = getPeriodRange(period)
  const budgetsQuery = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })
  const expenses = useMovements({ type: 'gasto', dateFrom: start, dateTo: end })
  const rates = useCurrencyRates(
    expenses.movements.map((movement) => movement.account_currency ?? settings.currency),
    settings.currency,
  )

  const spentByCategory = new Map<string, number>()
  const countByCategory = new Map<string, number>()
  for (const movement of expenses.movements) {
    if (!movement.category_id) continue
    const amount = rates.convert(movement.amount, movement.account_currency)
    spentByCategory.set(movement.category_id, (spentByCategory.get(movement.category_id) ?? 0) + amount)
    countByCategory.set(movement.category_id, (countByCategory.get(movement.category_id) ?? 0) + 1)
  }

  // Al ver el año completo, la meta es el presupuesto mensual x 12.
  const multiplier = period.month === null ? 12 : 1
  const budgets: BudgetWithProgress[] = (budgetsQuery.data ?? []).map((budget) => ({
    ...budget,
    spent: spentByCategory.get(budget.category_id) ?? 0,
    movementCount: countByCategory.get(budget.category_id) ?? 0,
    target: budget.amount * multiplier,
  }))

  const failed = budgetsQuery.error && !budgetsQuery.data
  return {
    budgets,
    loading: budgetsQuery.isPending || expenses.loading || rates.loading,
    error: failed ? errorMessage(budgetsQuery.error, 'No se pudieron cargar los presupuestos.') : expenses.error,
    missingRates: rates.missing,
  }
}
