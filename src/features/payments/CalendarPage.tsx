import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IconButton } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { ListCard, Page, RowLink, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { formatDueDate, formatFullDay, today } from '../../lib/dates'
import { formatCurrency } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { formatPeriod, getPeriodRange, shiftPeriod } from '../budgets/dateRange'
import { currentPeriod } from '../budgets/types'
import { useDebts } from '../debts/useDebts'
import { useSubscriptions } from '../subscriptions/useSubscriptions'
import { MonthGrid } from './components/MonthGrid'
import { Reminders } from './components/Reminders'
import { paymentDates, scheduledPayments } from './schedule'

export function CalendarPage() {
  const { settings } = useSettings()
  const subscriptions = useSubscriptions()
  const debts = useDebts()
  const [period, setPeriod] = useState(currentPeriod)
  const [selected, setSelected] = useState<string | null>(null)

  const payments = scheduledPayments(subscriptions.subscriptions, debts.debts)
  const rates = useCurrencyRates(
    payments.map((payment) => payment.currency ?? settings.currency),
    settings.currency,
  )

  const loading = subscriptions.loading || debts.loading
  const error = subscriptions.error ?? debts.error
  const { start, end } = getPeriodRange(period)
  const now = today()
  const isCurrentMonth = start <= now && now <= end
  // En el mes actual también sale lo que quedó vencido de meses anteriores.
  const month = paymentDates(payments, isCurrentMonth ? '' : start, end)
  const shown = selected ? month.filter((payment) => payment.date === selected) : month
  const total = shown.reduce(
    (sum, { amount, payment }) => sum + rates.convert(amount, payment.currency ?? settings.currency),
    0,
  )

  function changeMonth(offset: number) {
    setPeriod(shiftPeriod(period, offset))
    setSelected(null)
  }

  return (
    <Page title="Calendario de pagos">
      {loading && <ListSkeleton rows={4} />}
      {error && <ErrorNote message={error} />}

      {!loading && !error && payments.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          message="Aquí verás qué día toca pagar tus suscripciones y deudas."
          action={
            <Link to="/suscripciones" className={buttonClass('primary', 'sm')}>
              Agregar una suscripción
            </Link>
          }
        />
      )}

      {!loading && !error && payments.length > 0 && (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <IconButton label="Mes anterior" onClick={() => changeMonth(-1)} disabled={isCurrentMonth}>
                <ChevronLeft size={20} />
              </IconButton>
              <span aria-live="polite" className="text-[15px] font-semibold">
                {formatPeriod(period)}
              </span>
              <IconButton label="Mes siguiente" onClick={() => changeMonth(1)}>
                <ChevronRight size={20} />
              </IconButton>
            </div>
            <MonthGrid
              month={{ year: period.year, month: period.month ?? 0 }}
              payments={month}
              selected={selected}
              onSelect={setSelected}
            />
          </div>

          <MissingRatesNote currencies={rates.missing} />

          <Section
            title={selected ? formatFullDay(selected) : 'Por pagar'}
            aside={
              <span className="tabular text-[15px] font-semibold">
                {rates.loading ? '…' : formatCurrency(total, settings.currency)}
              </span>
            }
          >
            {shown.length === 0 ? (
              <p className="px-1 text-sm text-muted">No hay pagos en este mes.</p>
            ) : (
              <ListCard>
                {shown.map(({ key, payment, date, amount }) => (
                  <li key={key}>
                    <RowLink
                      to={payment.to}
                      title={payment.name}
                      subtitle={
                        <span className={date < now ? 'text-error-ink' : ''}>
                          {isCurrentMonth ? formatDueDate(date) : formatFullDay(date)}
                        </span>
                      }
                      value={formatCurrency(amount, payment.currency ?? settings.currency)}
                    />
                  </li>
                ))}
              </ListCard>
            )}
          </Section>

          <Reminders payments={payments} />
        </>
      )}
    </Page>
  )
}
