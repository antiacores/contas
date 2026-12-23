import { useDeferredValue, useState } from 'react'
import { ArrowRightLeft, ChevronDown, Search, Upload, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, IconButton } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { ListCard, Page } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton, MissingRatesNote } from '../../components/ui/states'
import { formatDayHeading } from '../../lib/dates'
import { formatRounded } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useCurrencyRates } from '../../lib/useCurrencyRates'
import { useAccounts } from '../accounts/useAccounts'
import { PeriodSelector } from '../budgets/components/PeriodSelector'
import { getPeriodRange } from '../budgets/dateRange'
import { currentPeriod, type BudgetPeriod } from '../budgets/types'
import { cashFlow, groupByDay, searchMovements } from './amounts'
import { MovementRow } from './components/MovementRow'
import { useMovementForm } from './movementForm'
import { MOVEMENT_TYPE_LABELS, type MovementType } from './types'
import { useMovements } from './useMovements'

const PAGE_SIZE = 100

export function MovementsPage() {
  const { settings } = useSettings()
  const { accounts } = useAccounts()
  const openMovementForm = useMovementForm()
  const [params, setParams] = useSearchParams()
  const accountId = params.get('cuenta') ?? ''
  const [type, setType] = useState<MovementType | ''>('')
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod)
  const [search, setSearch] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const searchText = useDeferredValue(search.trim())
  const isSearching = searchText !== ''
  const { start, end } = getPeriodRange(period)

  // Al buscar se ignora el mes: casi siempre buscas algo que no recuerdas cuándo fue.
  const { movements, loading, error } = useMovements({
    type: type || undefined,
    accountId: accountId || undefined,
    dateFrom: isSearching ? undefined : start,
    dateTo: isSearching ? undefined : end,
  })
  const rates = useCurrencyRates(
    movements.map((movement) => movement.account_currency ?? settings.currency),
    settings.currency,
  )

  const results = isSearching ? searchMovements(movements, searchText) : movements
  const flow = cashFlow(results, rates.convert)
  const hasFilters = Boolean(isSearching || type || accountId)

  function setAccount(id: string) {
    setParams(id ? { cuenta: id } : {}, { replace: true })
  }

  return (
    <Page
      title="Movimientos"
      action={
        <Link to="/importar" className={buttonClass('ghost', 'sm')}>
          <Upload size={18} aria-hidden="true" />
          Importar
        </Link>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search size={18} aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Buscar en todos tus movimientos"
            placeholder="Buscar en todos tus movimientos"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setVisible(PAGE_SIZE)
            }}
            className="min-h-12 w-full rounded-input bg-line/60 pr-12 pl-11 placeholder:text-muted"
          />
          {search && (
            <IconButton label="Limpiar búsqueda" onClick={() => setSearch('')} className="absolute top-0.5 right-0.5">
              <X size={18} />
            </IconButton>
          )}
        </div>

        <div className="flex gap-2">
          <FilterSelect
            label="Tipo"
            value={type}
            onChange={(value) => setType(value as MovementType | '')}
            options={Object.entries(MOVEMENT_TYPE_LABELS)}
            placeholder="Tipo"
          />
          <FilterSelect
            label="Cuenta"
            value={accountId}
            onChange={setAccount}
            options={accounts.map((account) => [account.id, account.name])}
            placeholder="Cuenta"
          />
          {(type || accountId) && (
            <button
              type="button"
              aria-label="Quitar filtros"
              onClick={() => {
                setType('')
                setAccount('')
              }}
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-line/60"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {!isSearching && <PeriodSelector period={period} onChange={setPeriod} />}

      {loading && <ListSkeleton rows={6} />}
      {error && <ErrorNote message={error} />}
      <MissingRatesNote currencies={rates.missing} />

      {!loading && !error && results.length === 0 && (
        <EmptyState
          icon={ArrowRightLeft}
          message={hasFilters ? 'No encontramos movimientos.' : 'No hay movimientos en este periodo.'}
          action={!hasFilters && <Button onClick={() => openMovementForm()}>Nuevo movimiento</Button>}
        />
      )}

      {results.length > 0 && (
        <>
          <dl className="grid grid-cols-3 gap-2 px-1">
            <Total label="Ingresos" value={formatRounded(flow.income, settings.currency)} />
            <Total label="Gastos" value={formatRounded(flow.expenses, settings.currency)} />
            <Total label="Diferencia" value={formatRounded(flow.net, settings.currency)} />
          </dl>

          {groupByDay(results.slice(0, visible)).map((day) => (
            <section key={day.date} className="flex flex-col gap-2">
              <h2 className="px-1 text-[13px] font-medium text-muted">{formatDayHeading(day.date)}</h2>
              <ListCard>
                {day.movements.map((movement) => (
                  <li key={movement.id}>
                    <MovementRow movement={movement} accountId={accountId || undefined} />
                  </li>
                ))}
              </ListCard>
            </section>
          ))}

          {results.length > visible && (
            <Button variant="secondary" onClick={() => setVisible((count) => count + PAGE_SIZE)}>
              Mostrar más
            </Button>
          )}
        </>
      )}
    </Page>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="tabular truncate font-medium">{value}</dd>
    </div>
  )
}

interface FilterSelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  options: [string, string][]
  placeholder: string
}

function FilterSelect({ label, value, onChange, options, placeholder }: FilterSelectProps) {
  return (
    <span className="relative min-w-0">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`min-h-10 w-full appearance-none truncate glass-card rounded-full pr-9 pl-4 font-medium ${
          value ? 'text-ink outline-1 outline-ink' : 'text-soft'
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
      />
    </span>
  )
}
