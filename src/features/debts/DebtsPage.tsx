import { useState } from 'react'
import { HandCoins, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CountUp } from '../../components/ui/CountUp'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Card, ListCard, Page, Progress, RowButton, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { daysUntil, formatDueDate } from '../../lib/dates'
import { formatCurrency, formatRounded } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import type { Account } from '../accounts/types'
import { useAccounts } from '../accounts/useAccounts'
import { DebtSheet } from './components/DebtSheet'
import { PaymentSheet } from './components/PaymentSheet'
import type { Debt } from './types'
import { useDebts } from './useDebts'

export function DebtsPage() {
  const { settings } = useSettings()
  const { debts, loading, error } = useDebts()
  const { accounts, loading: accountsLoading } = useAccounts()
  const [sheet, setSheet] = useState<{ debt: Debt | null } | null>(null)
  const [paying, setPaying] = useState<Debt | null>(null)

  const active = debts.filter((debt) => debt.active && debt.remaining_balance > 0)
  const finished = debts.filter((debt) => !debt.active || debt.remaining_balance <= 0)
  const rates = useCurrencyRates(
    active.map((debt) => debt.account_currency ?? settings.currency),
    settings.currency,
  )
  const owed = active.reduce((sum, debt) => sum + rates.convert(debt.remaining_balance, debt.account_currency), 0)

  const newButton = (
    <Button size="sm" onClick={() => setSheet({ debt: null })}>
      <Plus size={18} aria-hidden="true" />
      Nueva deuda
    </Button>
  )

  return (
    <Page title="Deudas" action={debts.length > 0 && accounts.length > 0 && newButton}>
      {(loading || accountsLoading) && <ListSkeleton />}
      {error && <ErrorNote message={error} />}

      {!loading && !accountsLoading && !error && debts.length === 0 && (
        <EmptyState
          icon={HandCoins}
          message="No tienes deudas registradas. Anota aquí un préstamo o una compra a meses para ver cuánto te falta."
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
            <p className="text-sm text-muted">Te falta pagar</p>
            <p className="tabular text-3xl font-semibold tracking-tight">
              {rates.loading ? '…' : <CountUp id="deudas" value={owed} currency={settings.currency} />}
            </p>
          </Card>
          <MissingRatesNote currencies={rates.missing} />
          <ListCard>
            {active.map((debt) => (
              <DebtRow
                key={debt.id}
                debt={debt}
                card={accounts.find((account) => account.id === debt.card_id)}
                onOpen={() => setSheet({ debt })}
                onPay={() => setPaying(debt)}
              />
            ))}
          </ListCard>
        </>
      )}

      {finished.length > 0 && (
        <Section title="Terminadas y archivadas">
          <ListCard>
            {finished.map((debt) => (
              <li key={debt.id}>
                <RowButton
                  onClick={() => setSheet({ debt })}
                  title={debt.name}
                  subtitle={debt.remaining_balance <= 0 ? 'Pagada' : 'Archivada'}
                  value={formatCurrency(debt.total_amount, debt.account_currency ?? settings.currency)}
                />
              </li>
            ))}
          </ListCard>
        </Section>
      )}

      {sheet && <DebtSheet debt={sheet.debt} accounts={accounts} onClose={() => setSheet(null)} />}
      {paying && (
        <PaymentSheet
          debt={paying}
          card={accounts.find((account) => account.id === paying.card_id)}
          onClose={() => setPaying(null)}
        />
      )}
    </Page>
  )
}

interface DebtRowProps {
  debt: Debt
  card: Account | undefined
  onOpen: () => void
  onPay: () => void
}

function DebtRow({ debt, card, onOpen, onPay }: DebtRowProps) {
  const { settings } = useSettings()
  const currency = debt.account_currency ?? settings.currency
  const isLate = daysUntil(debt.next_due_date) < 0
  const paid = debt.total_amount - debt.remaining_balance

  return (
    <li className="flex flex-col gap-3 px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[15px] font-medium">{debt.name}</span>
          <span className="text-[13px] text-muted">
            {formatCurrency(debt.monthly_payment, currency)} al mes
            {debt.interest_rate ? ` · ${debt.interest_rate}% anual` : ' · sin intereses'}
            {card && ` · en ${card.name}`}
          </span>
        </button>
        <Button variant="secondary" size="sm" aria-label={`Registrar pago de ${debt.name}`} onClick={onPay}>
          Pagar
        </Button>
      </div>
      <Progress label={`Pagado de ${debt.name}`} value={paid / debt.total_amount} />
      <div className="flex justify-between gap-3 text-[13px] text-muted">
        <span className="tabular">
          Faltan {formatRounded(debt.remaining_balance, currency)} de {formatRounded(debt.total_amount, currency)}
        </span>
        <span className={isLate ? 'text-error-ink' : ''}>{formatDueDate(debt.next_due_date)}</span>
      </div>
    </li>
  )
}
