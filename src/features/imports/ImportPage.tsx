import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Check, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Segmented, SelectField } from '../../components/ui/fields'
import { Card, ListCard, Page, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { formatNumericDate } from '../../lib/dates'
import { errorMessage } from '../../lib/errors'
import { formatCurrency } from '../../lib/format'
import { refreshAll } from '../../lib/queryClient'
import type { Account } from '../accounts/types'
import { useAccounts } from '../accounts/useAccounts'
import type { Category } from '../categories/types'
import { useCategories } from '../categories/useCategories'
import { createMovements, deleteMovements } from '../movements/api/movements'
import { MOVEMENT_TYPE_LABELS, type Movement } from '../movements/types'
import { useMovements } from '../movements/useMovements'
import { hasRequiredColumns, readTable, type Field, type Table } from './columns'
import { decodeText, parseCsv } from './csv'
import { balanceChanges, buildPlan, guessPositive, type ImportOptions, type RowIssue } from './plan'

const MAX_ROWS = 5000
const PREVIEW_ROWS = 5

export function ImportPage() {
  const { accounts, loading: accountsLoading, error: accountsError } = useAccounts()
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories()
  // Todo el historial: hace falta para reconocer lo que ya está registrado.
  const { movements, loading: movementsLoading, error: movementsError } = useMovements()
  const [table, setTable] = useState<Table | null>(null)
  const [savedIds, setSavedIds] = useState<string[] | null>(null)

  const error = accountsError ?? categoriesError ?? movementsError
  let content
  if (accountsLoading || categoriesLoading || movementsLoading) content = <ListSkeleton rows={4} />
  else if (error) content = <ErrorNote message={error} />
  else if (accounts.length === 0) {
    content = (
      <EmptyState
        icon={Upload}
        message="Primero crea la cuenta a la que pertenecen los movimientos."
        action={
          <Link to="/cuentas" className={buttonClass()}>
            Crear una cuenta
          </Link>
        }
      />
    )
  } else if (savedIds) {
    content = (
      <Done
        ids={savedIds}
        onReset={() => {
          setSavedIds(null)
          setTable(null)
        }}
      />
    )
  } else if (table) {
    content = (
      <Review
        table={table}
        accounts={accounts}
        categories={categories}
        existing={movements}
        onCancel={() => setTable(null)}
        onSaved={setSavedIds}
      />
    )
  } else content = <FilePicker onLoad={setTable} />

  return (
    <Page title="Importar" backTo="/exportar">
      {content}
    </Page>
  )
}

function FilePicker({ onLoad }: { onLoad: (table: Table) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite volver a elegir el mismo archivo
    if (!file) return
    setError(null)
    try {
      const bytes = await file.arrayBuffer()
      // Los archivos de Excel son un zip: siempre empiezan con "PK".
      const [first, second] = new Uint8Array(bytes)
      if (first === 0x50 && second === 0x4b) {
        setError('Ese es un archivo de Excel. Ábrelo y guárdalo como CSV.')
        return
      }
      const table = readTable(parseCsv(decodeText(bytes)))
      if (table.rows.length === 0) setError('El archivo no tiene movimientos.')
      else if (table.rows.length > MAX_ROWS) {
        setError(`El archivo tiene más de ${MAX_ROWS.toLocaleString('es-MX')} filas. Divídelo por año.`)
      } else onLoad(table)
    } catch {
      setError('No se pudo leer el archivo. Revisa que sea un CSV.')
    }
  }

  return (
    <>
      <EmptyState
        icon={Upload}
        message="Elige un archivo CSV de tu banco o uno que hayas exportado de Contas. Antes de guardar podrás revisarlo."
        action={<Button onClick={() => input.current?.click()}>Elegir archivo</Button>}
      />
      {/* Varios tipos: cada sistema llama distinto a un CSV y no deja elegir lo que no reconoce. */}
      <input
        ref={input}
        type="file"
        accept=".csv,.txt,.tsv,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel"
        aria-label="Archivo CSV"
        onChange={(event) => void handleFile(event)}
        className="hidden"
      />
      {error && <ErrorNote message={error} />}
    </>
  )
}

const COLUMN_FIELDS: { field: Field; label: string }[] = [
  { field: 'date', label: 'Fecha' },
  { field: 'description', label: 'Descripción' },
  { field: 'amount', label: 'Monto' },
  { field: 'charge', label: 'Cargos' },
  { field: 'deposit', label: 'Abonos' },
]

interface ReviewProps {
  table: Table
  accounts: Account[]
  categories: Category[]
  existing: Movement[]
  onCancel: () => void
  onSaved: (ids: string[]) => void
}

function Review({ table, accounts, categories, existing, onCancel, onSaved }: ReviewProps) {
  const [options, setOptions] = useState<ImportOptions>(() => ({
    columns: table.columns,
    // Con una sola cuenta no hay nada que elegir.
    accountId: accounts.length === 1 ? accounts[0].id : '',
    accountMap: {},
    positiveIs: guessPositive(table, table.columns),
  }))
  const [editingColumns, setEditingColumns] = useState(() => !hasRequiredColumns(table.columns))
  const [includeRepeated, setIncludeRepeated] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { columns } = options
  const needsAccount = columns.account === undefined
  const isReadable = hasRequiredColumns(columns) && (!needsAccount || options.accountId !== '')
  const plan = useMemo(
    () => (isReadable ? buildPlan(table, options, accounts, categories, existing) : null),
    [isReadable, table, options, accounts, categories, existing],
  )
  const selected = plan ? (includeRepeated ? [...plan.ready, ...plan.repeated] : plan.ready) : []
  const accountNames = new Map(accounts.map((account) => [account.id, account]))

  function setColumn(field: Field, value: string) {
    const next = { ...columns, [field]: value === '' ? undefined : Number(value) }
    // Un solo monto con signo, o cargos y abonos por separado; nunca los dos.
    if (field === 'amount' && value !== '') Object.assign(next, { charge: undefined, deposit: undefined })
    if ((field === 'charge' || field === 'deposit') && value !== '') next.amount = undefined
    setOptions({ ...options, columns: next, positiveIs: guessPositive(table, next) })
  }

  async function handleSave() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const ids = await createMovements(selected)
      onSaved(ids)
    } catch (err) {
      setError(errorMessage(err, 'No se pudo importar. Intenta de nuevo.'))
      setBusy(false)
    }
    void refreshAll()
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {needsAccount && (
          <SelectField
            label="¿De qué cuenta son?"
            value={options.accountId}
            onChange={(event) => setOptions({ ...options, accountId: event.target.value })}
          >
            <option value="">Elige una cuenta</option>
            <AccountOptions accounts={accounts} />
          </SelectField>
        )}

        {plan?.unknownAccounts.map((name) => (
          <SelectField
            key={name}
            label={`"${name}" es`}
            value={options.accountMap[name] ?? ''}
            onChange={(event) =>
              setOptions({ ...options, accountMap: { ...options.accountMap, [name]: event.target.value } })
            }
          >
            <option value="">No importar</option>
            <AccountOptions accounts={accounts} />
          </SelectField>
        ))}

        {columns.amount !== undefined && columns.type === undefined && (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-soft">Los montos sin signo menos son</p>
            <Segmented
              label="Los montos sin signo menos son"
              value={options.positiveIs}
              options={[
                { value: 'gasto', label: 'Gastos' },
                { value: 'ingreso', label: 'Ingresos' },
              ]}
              onChange={(positiveIs) => setOptions({ ...options, positiveIs })}
            />
          </div>
        )}

        {editingColumns ? (
          <Card className="grid grid-cols-2 gap-3 p-4">
            <p className="col-span-2 text-sm text-soft">Dinos qué columna del archivo es cada dato.</p>
            {COLUMN_FIELDS.map(({ field, label }) => (
              <SelectField
                key={field}
                label={label}
                value={columns[field] ?? ''}
                onChange={(event) => setColumn(field, event.target.value)}
              >
                <option value="">Ninguna</option>
                {table.header.map((name, index) => (
                  <option key={index} value={index}>
                    {name || `Columna ${index + 1}`}
                  </option>
                ))}
              </SelectField>
            ))}
          </Card>
        ) : (
          <Button variant="ghost" size="sm" className="self-start" onClick={() => setEditingColumns(true)}>
            Cambiar columnas
          </Button>
        )}
      </div>

      {plan && (
        <>
          {selected.length > 0 && (
            <Section title={selected.length === 1 ? '1 movimiento' : `${count(selected.length)} movimientos`}>
              <ListCard>
                {selected.slice(0, PREVIEW_ROWS).map((movement, index) => {
                  const account = accountNames.get(movement.account_id)!
                  const isPositive = movement.type === 'ingreso' || movement.type === 'ajuste'
                  return (
                    <li key={index} className="flex min-h-16 items-center gap-3 px-4 py-3">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[15px] font-medium">
                          {movement.description ?? MOVEMENT_TYPE_LABELS[movement.type]}
                        </span>
                        <span className="truncate text-[13px] text-muted">
                          {formatNumericDate(movement.date)} · {account.name}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-[15px] font-medium">
                        {formatCurrency(isPositive ? movement.amount : -movement.amount, account.currency)}
                      </span>
                    </li>
                  )
                })}
              </ListCard>
              {selected.length > PREVIEW_ROWS && (
                <p className="px-1 text-[13px] text-muted">Se muestran los primeros {PREVIEW_ROWS}.</p>
              )}
            </Section>
          )}

          {plan.repeated.length > 0 && (
            <label className="flex cursor-pointer items-start gap-3 rounded-card bg-sunken p-4">
              <input
                type="checkbox"
                checked={includeRepeated}
                onChange={(event) => setIncludeRepeated(event.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-ink"
              />
              <span className="text-sm text-soft">
                <span className="block font-medium text-ink">
                  {plan.repeated.length === 1
                    ? 'Importar también 1 que parece repetido'
                    : `Importar también ${count(plan.repeated.length)} que parecen repetidos`}
                </span>
                Ya tienes movimientos con la misma cuenta, fecha y monto.
              </span>
            </label>
          )}

          {plan.unknownCategories.length > 0 && (
            <p className="rounded-card bg-sunken px-4 py-3 text-sm text-soft">
              Se importarán sin categoría los de {plan.unknownCategories.join(', ')}, porque no existe en tus
              categorías.
            </p>
          )}

          {plan.issues.length > 0 && <Issues issues={plan.issues} />}

          {selected.length > 0 && (
            <Section title="Así quedarán tus saldos">
              <ListCard>
                {balanceChanges(accounts, selected).map(({ account, before, after }) => (
                  <li key={account.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
                    <span className="truncate text-[15px]">{account.name}</span>
                    <span className="tabular flex shrink-0 flex-col items-end">
                      <span className="text-[15px] font-medium">{formatCurrency(after, account.currency)}</span>
                      <span className="text-[13px] text-muted">Hoy {formatCurrency(before, account.currency)}</span>
                    </span>
                  </li>
                ))}
              </ListCard>
              <p className="px-1 text-[13px] text-muted">
                Si no coincide con tu banco, corrige el saldo inicial en Cuentas.
              </p>
            </Section>
          )}

          {selected.length === 0 && <ErrorNote message="No hay movimientos nuevos para importar." />}
        </>
      )}

      {error && <ErrorNote message={error} />}
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        <Button className="flex-1" onClick={() => void handleSave()} disabled={busy || selected.length === 0}>
          {busy ? 'Importando…' : selected.length > 0 ? `Importar ${count(selected.length)}` : 'Importar'}
        </Button>
      </div>
    </>
  )
}

function count(value: number): string {
  return value.toLocaleString('es-MX')
}

function AccountOptions({ accounts }: { accounts: Account[] }) {
  return accounts.map((account) => (
    <option key={account.id} value={account.id}>
      {account.name}
    </option>
  ))
}

const VISIBLE_ISSUES = 20

function Issues({ issues }: { issues: RowIssue[] }) {
  return (
    <details className="rounded-card bg-sunken p-4 text-sm">
      <summary className="cursor-pointer font-medium">
        {issues.length === 1 ? '1 fila no se importará' : `${count(issues.length)} filas no se importarán`}
      </summary>
      <ul className="mt-3 flex flex-col gap-3">
        {issues.slice(0, VISIBLE_ISSUES).map((issue) => (
          <li key={issue.line}>
            <span className="block text-soft">{issue.reason}</span>
            <span className="block truncate text-[13px] text-muted">
              Fila {issue.line}: {issue.text}
            </span>
          </li>
        ))}
      </ul>
      {issues.length > VISIBLE_ISSUES && (
        <p className="mt-3 text-[13px] text-muted">Y {count(issues.length - VISIBLE_ISSUES)} más.</p>
      )}
    </details>
  )
}

function Done({ ids, onReset }: { ids: string[]; onReset: () => void }) {
  const showToast = useToast()
  const [busy, setBusy] = useState(false)

  async function handleUndo() {
    if (busy) return
    setBusy(true)
    try {
      await deleteMovements(ids)
      showToast('Importación deshecha')
      onReset()
    } catch (err) {
      showToast(errorMessage(err, 'No se pudo deshacer. Intenta de nuevo.'))
      setBusy(false)
    }
    void refreshAll()
  }

  return (
    <EmptyState
      icon={Check}
      message={ids.length === 1 ? 'Se importó 1 movimiento.' : `Se importaron ${count(ids.length)} movimientos.`}
      action={
        <div className="flex flex-col gap-2">
          <Link to="/movimientos" className={buttonClass()}>
            Ver movimientos
          </Link>
          <Button variant="ghost" onClick={() => void handleUndo()} disabled={busy}>
            {busy ? 'Deshaciendo…' : 'Deshacer importación'}
          </Button>
        </div>
      }
    />
  )
}
