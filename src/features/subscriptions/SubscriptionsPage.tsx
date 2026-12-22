import { useState } from 'react'
import { Plus, Repeat } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandBadge } from '../../components/BrandBadge'
import { CountUp } from '../../components/ui/CountUp'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { ConfirmSheet } from '../../components/ui/ConfirmSheet'
import { Card, ListCard, Page, RowButton, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { daysUntil, formatDueDate } from '../../lib/dates'
import { formatCurrency } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { useAccounts } from '../accounts/useAccounts'
import { useCategories } from '../categories/useCategories'
import { markSubscriptionAsPaid } from './api/subscriptions'
import { SubscriptionSheet } from './components/SubscriptionSheet'
import { monthlyCost } from './dateUtils'
import { findServiceByName } from './services'
import { FREQUENCY_LABELS, type Subscription } from './types'
import { useSubscriptions } from './useSubscriptions'

export function SubscriptionsPage() {
  const { settings } = useSettings()
  const { subscriptions, loading, error } = useSubscriptions()
  const { accounts, loading: accountsLoading } = useAccounts()
  const { categories } = useCategories()
  const [sheet, setSheet] = useState<{ subscription: Subscription | null } | null>(null)
  const [paying, setPaying] = useState<Subscription | null>(null)

  const active = subscriptions.filter((subscription) => subscription.active)
  const paused = subscriptions.filter((subscription) => !subscription.active)
  const rates = useCurrencyRates(
    active.map((subscription) => subscription.currency),
    settings.currency,
  )
  const monthlyTotal = active.reduce(
    (sum, { amount, currency, frequency }) => sum + monthlyCost(rates.convert(amount, currency), frequency),
    0,
  )

  const newButton = (
    <Button size="sm" onClick={() => setSheet({ subscription: null })}>
      <Plus size={18} aria-hidden="true" />
      Nueva
    </Button>
  )

  return (
    <Page title="Suscripciones" action={subscriptions.length > 0 && accounts.length > 0 && newButton}>
      {(loading || accountsLoading) && <ListSkeleton />}
      {error && <ErrorNote message={error} />}

      {!loading && !accountsLoading && !error && subscriptions.length === 0 && (
        <EmptyState
          icon={Repeat}
          message="Anota lo que pagas cada mes, como Netflix o el gimnasio, y te avisamos en Inicio cuando toque."
          action={
            accounts.length > 0 ? (
              newButton
            ) : (
              <Link to="/cuentas" className={buttonClass('primary', 'sm')}>
                Primero crea una cuenta
              </Link>
            )
          }
        />
      )}

      {active.length > 0 && (
        <>
          <Card className="p-5">
            <p className="text-sm text-muted">Al mes pagas</p>
            <p className="tabular text-3xl font-semibold tracking-tight">
              {rates.loading ? '…' : <CountUp id="suscripciones" value={monthlyTotal} currency={settings.currency} />}
            </p>
          </Card>
          <MissingRatesNote currencies={rates.missing} />
          <ListCard>
            {active.map((subscription) => {
              const isLate = daysUntil(subscription.next_payment_date) < 0
              return (
                <li key={subscription.id} className="flex items-center pr-3">
                  <RowButton
                    onClick={() => setSheet({ subscription })}
                    leading={
                      <BrandBadge name={subscription.name} domain={findServiceByName(subscription.name)?.domain} />
                    }
                    title={subscription.name}
                    subtitle={
                      <span className={isLate ? 'text-error-ink' : ''}>
                        {formatDueDate(subscription.next_payment_date)}
                      </span>
                    }
                    value={formatCurrency(subscription.amount, subscription.currency)}
                    detail={subscription.frequency !== 'mensual' && FREQUENCY_LABELS[subscription.frequency]}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`Registrar pago de ${subscription.name}`}
                    onClick={() => setPaying(subscription)}
                  >
                    Pagar
                  </Button>
                </li>
              )
            })}
          </ListCard>
        </>
      )}

      {paused.length > 0 && (
        <Section title="En pausa">
          <ListCard>
            {paused.map((subscription) => (
              <li key={subscription.id}>
                <RowButton
                  onClick={() => setSheet({ subscription })}
                  leading={
                    <BrandBadge name={subscription.name} domain={findServiceByName(subscription.name)?.domain} />
                  }
                  title={subscription.name}
                  subtitle={FREQUENCY_LABELS[subscription.frequency]}
                  value={formatCurrency(subscription.amount, subscription.currency)}
                />
              </li>
            ))}
          </ListCard>
        </Section>
      )}

      {sheet && (
        <SubscriptionSheet
          subscription={sheet.subscription}
          accounts={accounts}
          categories={categories}
          onClose={() => setSheet(null)}
        />
      )}
      {paying && (
        <ConfirmSheet
          title={`Pagar ${paying.name}`}
          message={`Se registrará un gasto de ${formatCurrency(paying.amount, paying.currency)} en ${paying.account_name} con fecha de hoy.`}
          confirmLabel="Registrar pago"
          success="Pago registrado"
          onConfirm={() => markSubscriptionAsPaid(paying)}
          onClose={() => setPaying(null)}
        />
      )}
    </Page>
  )
}
