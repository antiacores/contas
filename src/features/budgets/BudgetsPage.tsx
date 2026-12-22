import { useState } from 'react'
import { Gauge, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CountUp } from '../../components/ui/CountUp'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Card, ListCard, Page, Progress } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { formatRounded } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useCategories } from '../categories/useCategories'
import { BudgetRow } from './components/BudgetRow'
import { BudgetSheet } from './components/BudgetSheet'
import { PeriodSelector } from './components/PeriodSelector'
import { currentPeriod, type Budget, type BudgetPeriod } from './types'
import { useBudgets } from './useBudgets'

export function BudgetsPage() {
  const { settings } = useSettings()
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod)
  const { budgets, loading, error, missingRates } = useBudgets(period)
  const { categories, loading: categoriesLoading } = useCategories()
  const [sheet, setSheet] = useState<{ budget: Budget | null } | null>(null)

  const budgeted = new Set(budgets.map((budget) => budget.category_id))
  const expenseCategories = categories.filter((category) => category.type === 'gasto')
  const available = expenseCategories.filter((category) => !budgeted.has(category.id))

  const spent = budgets.reduce((sum, budget) => sum + budget.spent, 0)
  const target = budgets.reduce((sum, budget) => sum + budget.target, 0)
  const isEmpty = !loading && !error && !categoriesLoading && budgets.length === 0

  const newButton = (
    <Button size="sm" onClick={() => setSheet({ budget: null })}>
      <Plus size={18} aria-hidden="true" />
      Nuevo
    </Button>
  )

  return (
    <Page title="Presupuestos" action={budgets.length > 0 && available.length > 0 && newButton}>
      {loading && <ListSkeleton />}
      {error && <ErrorNote message={error} />}

      {isEmpty &&
        (expenseCategories.length === 0 ? (
          <EmptyState
            icon={Gauge}
            message="Primero crea categorías de gasto, como Supermercado o Transporte."
            action={
              <Link to="/categorias" className={buttonClass('primary', 'sm')}>
                Ir a Categorías
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon={Gauge}
            message="Decide cuánto quieres gastar al mes en cada categoría y te diremos cuánto te queda."
            action={newButton}
          />
        ))}

      {budgets.length > 0 && !loading && (
        <>
          <PeriodSelector period={period} onChange={setPeriod} />
          <MissingRatesNote currencies={missingRates} />

          <Card className="flex flex-col gap-3 p-5">
            <div>
              <p className="text-sm text-muted">{spent > target ? 'Te pasaste' : 'Te quedan'}</p>
              <p className="tabular text-3xl font-semibold tracking-tight">
                <CountUp id="presupuestos" value={Math.abs(target - spent)} currency={settings.currency} />
              </p>
            </div>
            <Progress
              label="Presupuesto total gastado"
              value={spent / target}
              tone={spent > target ? 'error' : 'neutral'}
            />
            <p className="tabular text-[13px] text-muted">
              {formatRounded(spent, settings.currency)} de {formatRounded(target, settings.currency)}
            </p>
          </Card>

          <ListCard>
            {budgets.map((budget) => (
              <li key={budget.id}>
                <button
                  type="button"
                  onClick={() => setSheet({ budget })}
                  className="flex w-full transition-colors hover:bg-sunken"
                >
                  <BudgetRow budget={budget} />
                </button>
              </li>
            ))}
          </ListCard>
        </>
      )}

      {sheet && <BudgetSheet budget={sheet.budget} categories={available} onClose={() => setSheet(null)} />}
    </Page>
  )
}
