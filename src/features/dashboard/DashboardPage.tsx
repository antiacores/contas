import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { CountUp } from '../../components/ui/CountUp'
import { Card, ListCard, RowLink, Section } from '../../components/ui/layout'
import { ErrorNote, ListSkeleton, MissingRatesNote, Skeleton } from '../../components/ui/states'
import { daysUntil, formatDueDate, MONTH_NAMES } from '../../lib/dates'
import { formatCurrency, formatRounded } from '../../lib/format'
import { useAuth } from '../../lib/auth/useAuth'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { useAccounts } from '../accounts/useAccounts'
import { BudgetRow } from '../budgets/components/BudgetRow'
import { getPeriodRange } from '../budgets/dateRange'
import { mostUsed } from '../budgets/mostUsed'
import { currentPeriod } from '../budgets/types'
import { useBudgets } from '../budgets/useBudgets'
import { GoalCard } from '../goals/components/GoalCard'
import { useGoals } from '../goals/useGoals'
import { cashFlow, type CashFlow } from '../movements/amounts'
import { MovementRow } from '../movements/components/MovementRow'
import { useMovements } from '../movements/useMovements'
import { upcomingPayments } from '../payments/upcoming'
import { useScheduledPayments } from '../payments/useScheduledPayments'
import { PendingPayments } from '../wallet/components/PendingPayments'
import { FirstSteps } from './components/FirstSteps'
import { calculateNetWorth, type NetWorth } from './netWorth'

export function DashboardPage() {
  const { user } = useAuth()
  const { settings, loading: settingsLoading } = useSettings()
  const period = currentPeriod()
  const { start, end } = getPeriodRange(period)

  const accounts = useAccounts()
  const goals = useGoals()
  const recent = useMovements({ limit: 5 })
  const month = useMovements({ dateFrom: start, dateTo: end })
  const budgets = useBudgets(period)
  const scheduled = useScheduledPayments()

  const rates = useCurrencyRates(
    accounts.accounts.map((account) => account.currency),
    settings.currency,
  )

  const name: string = user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? ''
  const totalsLoading = accounts.loading || goals.loading || settingsLoading || rates.loading
  const payments = scheduled.loading ? [] : upcomingPayments(scheduled.payments).slice(0, 4)
  const topBudgets = mostUsed(budgets.budgets, 3)
  const error = accounts.error ?? recent.error ?? month.error

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-10 sm:px-8">
      <header className="flex min-h-20 items-center justify-between gap-3 pt-3 pb-3 md:pt-8">
        <h1 className="truncate text-2xl font-semibold tracking-tight">
          {name ? `Hola, ${name.split(' ')[0]}` : 'Inicio'}
        </h1>
        <Link to="/configuracion" aria-label="Configuración" className="rounded-full md:hidden">
          <Avatar />
        </Link>
      </header>

      {error && <ErrorNote message={error} />}

      {!accounts.loading && !accounts.error && accounts.accounts.length === 0 ? (
        <FirstSteps />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-8">
          <div className="rise flex min-w-0 flex-col gap-6">
            {totalsLoading ? (
              <Skeleton className="h-44" />
            ) : (
              !accounts.error && (
                <NetWorthCard
                  netWorth={calculateNetWorth(accounts.accounts, goals.goals, rates.convert)}
                  currency={settings.currency}
                />
              )
            )}
            <MissingRatesNote currencies={rates.missing} />
            <PendingPayments />

            {month.loading || rates.loading ? (
              <Skeleton className="h-32" />
            ) : (
              !month.error && (
                <MonthCard
                  title={MONTH_NAMES[period.month!]}
                  flow={cashFlow(month.movements, rates.convert)}
                  currency={settings.currency}
                />
              )
            )}

            <Section title="Últimos movimientos" link={{ to: '/movimientos', label: 'Ver todos' }}>
              {recent.loading ? (
                <ListSkeleton />
              ) : recent.movements.length === 0 ? (
                <Hint>No hay movimientos. Toca el botón + para registrar el primero.</Hint>
              ) : (
                <ListCard>
                  {recent.movements.map((movement) => (
                    <li key={movement.id}>
                      <MovementRow movement={movement} showDate />
                    </li>
                  ))}
                </ListCard>
              )}
            </Section>
          </div>

          <div className="rise flex min-w-0 flex-col gap-6">
            {payments.length > 0 && (
              <Section title="Próximos pagos" link={{ to: '/calendario', label: 'Calendario' }}>
                <ListCard>
                  {payments.map(({ key, payment, date, amount }) => (
                    <li key={key}>
                      <RowLink
                        to={payment.to}
                        title={payment.name}
                        subtitle={
                          <span className={daysUntil(date) < 0 ? 'text-error-ink' : ''}>
                            {formatDueDate(date)}
                            {payment.approximate && ' · aproximado'}
                          </span>
                        }
                        value={formatCurrency(amount, payment.currency ?? settings.currency)}
                      />
                    </li>
                  ))}
                </ListCard>
              </Section>
            )}

            {!budgets.loading && (
              <Section title="Presupuestos" link={{ to: '/presupuestos', label: 'Ver todos' }}>
                {topBudgets.length === 0 ? (
                  <Hint>Decide cuánto quieres gastar al mes y te diremos cuánto te queda.</Hint>
                ) : (
                  <ListCard>
                    {topBudgets.map((budget) => (
                      <li key={budget.id}>
                        <Link to="/presupuestos" className="block transition-colors hover:bg-sunken">
                          <BudgetRow budget={budget} />
                        </Link>
                      </li>
                    ))}
                  </ListCard>
                )}
              </Section>
            )}

            {!goals.loading && (
              <Section title="Ahorros" link={{ to: '/ahorros', label: 'Ver todos' }}>
                {goals.goals.length === 0 ? (
                  <Hint>No tienes metas todavía.</Hint>
                ) : (
                  <ListCard>
                    {goals.goals.slice(0, 3).map((goal) => (
                      <li key={goal.id}>
                        <GoalCard goal={goal} />
                      </li>
                    ))}
                  </ListCard>
                )}
              </Section>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Hint({ children }: { children: ReactNode }) {
  return <Card className="px-5 py-6 text-center text-sm text-muted">{children}</Card>
}

function NetWorthCard({ netWorth, currency }: { netWorth: NetWorth; currency: string }) {
  const parts = [
    { label: 'Disponible', value: netWorth.available },
    { label: 'Ahorros', value: netWorth.saved },
    { label: 'Debes en tarjetas', value: netWorth.owed },
  ].filter((part) => part.value !== 0)

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6">
      <div>
        <h2 className="text-sm text-muted">Patrimonio</h2>
        <p className="tabular text-[40px] leading-tight font-semibold tracking-tight">
          <CountUp id="patrimonio" value={netWorth.total} currency={currency} />
        </p>
      </div>
      {parts.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-3 border-t border-line pt-4">
          {parts.map((part) => (
            <Figure key={part.label} label={part.label} value={formatRounded(part.value, currency)} />
          ))}
        </dl>
      )}
    </Card>
  )
}

function MonthCard({ title, flow, currency }: { title: string; flow: CashFlow; currency: string }) {
  return (
    <Section title={title} link={{ to: '/estadisticas', label: 'Estadísticas' }}>
      <Card className="p-5 sm:p-6">
        <dl className="flex flex-wrap justify-between gap-x-6 gap-y-3">
          <Figure label="Ingresos" value={formatRounded(flow.income, currency)} />
          <Figure label="Gastos" value={formatRounded(flow.expenses, currency)} />
          <Figure
            label={flow.net < 0 ? 'Gastaste de más' : 'Te queda'}
            value={formatRounded(Math.abs(flow.net), currency)}
            tone={flow.net < 0 ? 'text-error-ink' : 'text-success-ink'}
          />
        </dl>
      </Card>
    </Section>
  )
}

function Figure({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className={`tabular font-semibold ${tone}`}>{value}</dd>
    </div>
  )
}
