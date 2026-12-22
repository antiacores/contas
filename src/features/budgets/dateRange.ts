import { MONTH_NAMES, toISODate } from '../../lib/dates'
import type { BudgetPeriod } from './types'

// Devuelve el rango [start, end] en formato YYYY-MM-DD para el periodo dado.
// month=null implica el año completo.
export function getPeriodRange(period: BudgetPeriod): { start: string; end: string } {
  if (period.month === null) return { start: `${period.year}-01-01`, end: `${period.year}-12-31` }
  return {
    start: toISODate(new Date(period.year, period.month, 1)),
    end: toISODate(new Date(period.year, period.month + 1, 0)), // día 0 = último día del mes anterior
  }
}

export function shiftPeriod(period: BudgetPeriod, offset: number): BudgetPeriod {
  if (period.month === null) return { year: period.year + offset, month: null }
  const date = new Date(period.year, period.month + offset, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function formatPeriod(period: BudgetPeriod): string {
  return period.month === null ? String(period.year) : `${MONTH_NAMES[period.month]} ${period.year}`
}

export function isCurrentOrFuture(period: BudgetPeriod): boolean {
  const now = new Date()
  if (period.month === null) return period.year >= now.getFullYear()
  return period.year * 12 + period.month >= now.getFullYear() * 12 + now.getMonth()
}
