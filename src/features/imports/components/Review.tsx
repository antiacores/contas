import { useMemo, useState, type ReactNode } from 'react'
import { Button } from '../../../components/ui/Button'
import { Segmented, SelectField } from '../../../components/ui/fields'
import { Card, ListCard, Section } from '../../../components/ui/layout'
import { ErrorNote } from '../../../components/ui/states'
import { errorMessage } from '../../../lib/errors'
import { formatCurrency } from '../../../lib/format'
import { refreshAll } from '../../../lib/queryClient'
import type { Account } from '../../accounts/types'
import type { Category } from '../../categories/types'
import { createMovements } from '../../movements/api/movements'
import type { Movement } from '../../movements/types'
import { hasRequiredColumns, type Columns, type Field } from '../columns'
import { count } from '../count'
import {
  applyEdit,
  balanceChanges,
  buildPlan,
  guessPositive,
  mayBeTransfer,
  type ImportOptions,
  type PlannedRow,
  type RowEdit,
  type RowIssue,
} from '../plan'
import type { ImportFile } from '../readFile'
import { RowGroup } from './RowGroup'
import { RowSheet } from './RowSheet'

const COLUMN_FIELDS: { field: Field; label: string }[] = [
  { field: 'date', label: 'Fecha' },
  { field: 'description', label: 'Descripción' },
  { field: 'amount', label: 'Monto' },
  { field: 'charge', label: 'Cargos' },
  { field: 'deposit', label: 'Abonos' },
]

interface ReviewProps {
  file: ImportFile
  accounts: Account[]
  categories: Category[]
  existing: Movement[]
  onCancel: () => void
  onSaved: (ids: string[]) => void
}

export function Review({ file, accounts, categories, existing, onCancel, onSaved }: ReviewProps) {
  const { table, installments, internal, matchesTotals } = file
  const accountsById = useMemo(() => new Map(accounts.map((account) => [account.id, account])), [accounts])
  const categoriesById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories])
  const [options, setOptions] = useState<ImportOptions>(() => ({
    columns: table.columns,
    accountId: file.accountId,
    accountMap: {},
    positiveIs: guessPositive(table, table.columns, accountsById.get(file.accountId)),
  }))
  const [editingColumns, setEditingColumns] = useState(() => !hasRequiredColumns(table.columns))
  // Lo que la persona cambió, por número de fila.
  const [choices, setChoices] = useState<Record<number, boolean>>({})
  const [edits, setEdits] = useState<Record<number, RowEdit>>({})
  const [editing, setEditing] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { columns } = options
  const needsAccount = columns.account === undefined
  const isReadable = hasRequiredColumns(columns) && (!needsAccount || options.accountId !== '')
  const plan = useMemo(
    () => (isReadable ? buildPlan(table, options, accounts, categories, existing) : null),
    [isReadable, table, options, accounts, categories, existing],
  )
  const rows = useMemo(() => plan?.rows.map((row) => applyEdit(row, edits[row.line])) ?? [], [plan, edits])

  const isChosen = (row: PlannedRow) => choices[row.line] ?? row.status === 'nuevo'
  const selected = rows.filter(isChosen).map((row) => row.movement)
  const newRows = rows.filter((row) => row.status === 'nuevo')
  const repeatedRows = rows.filter((row) => row.status === 'repetido')
  const earlierRows = rows.filter((row) => row.status === 'anterior')
  const editingRow = plan?.rows.find((row) => row.line === editing)

  // Otra cuenta u otras columnas cambian qué es cada fila: lo elegido ya no vale.
  function changeOptions(changes: Partial<ImportOptions>) {
    setOptions({ ...options, ...changes })
    setChoices({})
    setEdits({})
  }

  function setAccount(accountId: string) {
    changeOptions({ accountId, positiveIs: guessPositive(table, columns, accountsById.get(accountId)) })
  }

  function setColumn(field: Field, value: string) {
    const next: Columns = { ...columns, [field]: value === '' ? undefined : Number(value) }
    // Un solo monto con signo, o cargos y abonos por separado; nunca los dos.
    if (field === 'amount' && value !== '') Object.assign(next, { charge: undefined, deposit: undefined })
    if ((field === 'charge' || field === 'deposit') && value !== '') next.amount = undefined
    changeOptions({ columns: next, positiveIs: guessPositive(table, next, accountsById.get(options.accountId)) })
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

  const groupProps = {
    accounts: accountsById,
    categories: categoriesById,
    isChosen,
    onChoose: (changed: PlannedRow[], chosen: boolean) =>
      setChoices({ ...choices, ...Object.fromEntries(changed.map((row) => [row.line, chosen])) }),
    onEdit: (row: PlannedRow) => setEditing(row.line),
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {needsAccount && (
          <SelectField
            label="¿De qué cuenta son?"
            value={options.accountId}
            onChange={(event) => setAccount(event.target.value)}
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
            onChange={(event) => changeOptions({ accountMap: { ...options.accountMap, [name]: event.target.value } })}
          >
            <option value="">No importar</option>
            <AccountOptions accounts={accounts} />
          </SelectField>
        ))}

        {isReadable && columns.amount !== undefined && columns.type === undefined && (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-soft">Los montos sin signo menos son</p>
            <Segmented
              label="Los montos sin signo menos son"
              value={options.positiveIs}
              options={[
                { value: 'gasto', label: 'Gastos' },
                { value: 'ingreso', label: 'Ingresos' },
              ]}
              onChange={(positiveIs) => changeOptions({ positiveIs })}
            />
          </div>
        )}

        {/* En un PDF las columnas las arma Contas: no hay nada que corregir. */}
        {table.isStatement ? null : editingColumns ? (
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
          {matchesTotals === true && (
            <Note>Lo que leímos suma lo mismo que los totales que trae tu estado de cuenta.</Note>
          )}
          {matchesTotals === false && (
            <Note>
              Lo que leímos no suma lo mismo que los totales de tu estado de cuenta. Puede faltar algún movimiento:
              compáralo con el PDF antes de guardar.
            </Note>
          )}

          {newRows.length > 0 && (
            <RowGroup
              key={`nuevos-${options.accountId}`}
              title={newRows.length === 1 ? '1 nuevo' : `${count(newRows.length)} nuevos`}
              hint={
                newRows.some((row) => mayBeTransfer(row.movement))
                  ? 'Si pagaste una tarjeta o moviste dinero entre tus cuentas, toca el movimiento y dinos con cuál.'
                  : undefined
              }
              rows={newRows}
              startsOpen
              {...groupProps}
            />
          )}
          {newRows.length === 0 && plan.issues.length === 0 && rows.length > 0 && (
            <Note>No hay nada nuevo que agregar.</Note>
          )}

          {repeatedRows.length > 0 && (
            <RowGroup
              key={`repetidos-${options.accountId}`}
              title={repeatedRows.length === 1 ? '1 ya lo tienes' : `${count(repeatedRows.length)} ya los tienes`}
              hint="Hay uno igual en la misma cuenta, por el mismo monto y en días cercanos. No se agregan, salvo que los elijas."
              rows={repeatedRows}
              startsOpen={false}
              {...groupProps}
            />
          )}

          {earlierRows.length > 0 && (
            <RowGroup
              key={`anteriores-${options.accountId}`}
              title={earlierRows.length === 1 ? '1 anterior' : `${count(earlierRows.length)} anteriores`}
              hint="Son de antes de que agregaras la cuenta, así que ya están dentro de su saldo inicial. Si los eliges, tu saldo cambiará."
              rows={earlierRows}
              startsOpen={false}
              {...groupProps}
            />
          )}

          {installments > 0 && (
            <Note>
              {installments === 1
                ? 'No agregamos 1 compra a meses: '
                : `No agregamos ${count(installments)} compras a meses: `}
              ya cuentan en el saldo de tu tarjeta. Llévalas en Deudas.
            </Note>
          )}

          {internal > 0 && (
            <Note>No agregamos lo que moviste entre tu cuenta y tus Cajitas: sigue siendo el mismo dinero.</Note>
          )}

          {plan.unknownCategories.length > 0 && (
            <Note>
              Se importarán sin categoría los de {plan.unknownCategories.join(', ')}, porque no existe en tus
              categorías.
            </Note>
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

      {editingRow && (
        <RowSheet
          movement={editingRow.movement}
          edit={edits[editingRow.line] ?? suggestedEdit(editingRow)}
          accounts={accounts}
          categories={categories}
          existing={existing}
          onSave={(edit) => setEdits({ ...edits, [editingRow.line]: edit })}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

// Con una sola cuenta posible ya aparece elegida; la persona solo confirma.
function suggestedEdit({ suggestedAccountIds }: PlannedRow): RowEdit {
  return suggestedAccountIds.length === 1 ? { transferAccountId: suggestedAccountIds[0] } : {}
}

function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-card bg-sunken px-4 py-3 text-sm text-soft">{children}</p>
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
