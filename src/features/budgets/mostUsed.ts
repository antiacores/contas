import type { BudgetWithProgress } from './types'

// Primero los de más movimientos en el periodo. Si empatan, el más cerca de su límite.
export function mostUsed(budgets: BudgetWithProgress[], limit: number): BudgetWithProgress[] {
  return [...budgets]
    .sort((a, b) => b.movementCount - a.movementCount || b.spent / b.target - a.spent / a.target)
    .slice(0, limit)
}
