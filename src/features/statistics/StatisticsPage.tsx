import { useState } from 'react'
import { ChartNoAxesColumn } from 'lucide-react'
import { CountUp } from '../../components/ui/CountUp'
import { Button } from '../../components/ui/Button'
import { Card, Page, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { formatRounded } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { PeriodSelector } from '../budgets/components/PeriodSelector'
import { currentPeriod, type BudgetPeriod } from '../budgets/types'
import { useMovementForm } from '../movements/movementForm'
import type { CategoryTotal } from './breakdown'
import { MonthlyFlowChart } from './components/MonthlyFlowChart'
import { NetWorthChart } from './components/NetWorthChart'
import { useStatistics } from './useStatistics'

export function StatisticsPage() {
  const { settings } = useSettings()
  const openMovementForm = useMovementForm()
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod)
  const stats = useStatistics(period)
  const { currency } = settings

  if (stats.loading || stats.error || stats.isEmpty) {
    return (
      <Page title="Estadísticas">
        {stats.loading ? (
          <ListSkeleton rows={6} />
        ) : stats.error ? (
          <ErrorNote message={stats.error} />
        ) : (
          <EmptyState
            icon={ChartNoAxesColumn}
            message="Registra tus gastos unos días y aquí verás en qué se va tu dinero."
            action={<Button onClick={() => openMovementForm()}>Nuevo movimiento</Button>}
          />
        )}
      </Page>
    )
  }

  return (
    <Page title="Estadísticas">
      <MissingRatesNote currencies={stats.missingRates} />

      <div className="flex flex-col gap-3">
        <PeriodSelector period={period} onChange={setPeriod} />
        <Card className="flex flex-col gap-5 p-5">
          <div>
            <p className="text-sm text-muted">Gastaste</p>
            <p className="tabular text-3xl font-semibold tracking-tight">
              <CountUp id="gastos" value={stats.flow.expenses} currency={currency} />
            </p>
            <Comparison
              current={stats.flow.expenses}
              previous={stats.previousFlow.expenses}
              currency={currency}
              label={period.month === null ? 'el año anterior' : 'el mes anterior'}
            />
          </div>
          {stats.categories.length > 0 ? (
            <CategoryBars categories={stats.categories} currency={currency} />
          ) : (
            <p className="text-sm text-muted">No hay gastos en este periodo.</p>
          )}
        </Card>
      </div>

      <Section title="Ingresos y gastos">
        <Card className="p-5">
          <MonthlyFlowChart data={stats.months} currency={currency} />
        </Card>
      </Section>

      <Section title="Patrimonio">
        <Card className="p-5">
          <NetWorthChart data={stats.netWorth} currency={currency} />
        </Card>
      </Section>
    </Page>
  )
}

function Comparison({
  current,
  previous,
  currency,
  label,
}: {
  current: number
  previous: number
  currency: string
  label: string
}) {
  if (previous === 0) return null
  const difference = current - previous
  return (
    <p className="tabular mt-1 text-sm text-soft">
      {formatRounded(Math.abs(difference), currency)} {difference > 0 ? 'más' : 'menos'} que {label}
    </p>
  )
}

const VISIBLE_CATEGORIES = 6

// Barras ordenadas en un solo tono: comparar largos es más fácil que comparar
// rebanadas de un pastel, y no hace falta un color por categoría.
function CategoryBars({ categories, currency }: { categories: CategoryTotal[]; currency: string }) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? categories : categories.slice(0, VISIBLE_CATEGORIES)
  const max = categories[0].total

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {visible.map((category) => (
          <li key={category.id} className="flex flex-col gap-1.5">
            <span className="flex justify-between gap-3 text-[15px]">
              <span className="truncate">{category.name}</span>
              <span className="tabular shrink-0">
                {formatRounded(category.total, currency)}
                <span className="ml-2 inline-block w-9 text-right text-[13px] text-muted">
                  {Math.round(category.share * 100)}%
                </span>
              </span>
            </span>
            <span
              aria-hidden="true"
              className="h-2 rounded-r-[4px] bg-sand"
              style={{ width: `${(category.total / max) * 100}%` }}
            />
          </li>
        ))}
      </ul>
      {categories.length > VISIBLE_CATEGORIES && (
        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Ver menos' : `Ver las ${categories.length}`}
        </Button>
      )}
    </div>
  )
}
