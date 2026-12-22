import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { useAccounts } from '../accounts/useAccounts'
import { getPeriodRange, shiftPeriod } from '../budgets/dateRange'
import type { BudgetPeriod } from '../budgets/types'
import { listAllContributions } from '../goals/api/contributions'
import { cashFlow } from '../movements/amounts'
import { useMovements } from '../movements/useMovements'
import { expensesByCategory, monthlyTotals } from './breakdown'
import { buildNetWorthHistory } from './netWorthHistory'

export function useStatistics(period: BudgetPeriod) {
  const { settings } = useSettings()
  const { accounts, loading: accountsLoading, error: accountsError } = useAccounts()
  // Todo el historial: hace falta para reconstruir el patrimonio de meses pasados.
  const { movements, loading: movementsLoading, error: movementsError } = useMovements()
  const contributions = useQuery({ queryKey: ['all-contributions'], queryFn: listAllContributions })
  const rates = useCurrencyRates(
    accounts.map((account) => account.currency),
    settings.currency,
  )

  const { start, end } = getPeriodRange(period)
  const previous = getPeriodRange(shiftPeriod(period, -1))

  const inRange = useMemo(() => {
    const filter = (from: string, to: string) => movements.filter((m) => m.date >= from && m.date <= to)
    return { current: filter(start, end), previous: filter(previous.start, previous.end) }
  }, [movements, start, end, previous.start, previous.end])

  return {
    categories: expensesByCategory(inRange.current, rates.convert),
    flow: cashFlow(inRange.current, rates.convert),
    previousFlow: cashFlow(inRange.previous, rates.convert),
    months: monthlyTotals(movements, rates.convert),
    netWorth: buildNetWorthHistory(accounts, movements, contributions.data ?? [], rates.convert),
    isEmpty: movements.length === 0,
    loading: accountsLoading || movementsLoading || contributions.isPending || rates.loading,
    error:
      accountsError ??
      movementsError ??
      (contributions.isError ? errorMessage(contributions.error, 'No se pudieron cargar las estadísticas.') : null),
    missingRates: rates.missing,
  }
}
