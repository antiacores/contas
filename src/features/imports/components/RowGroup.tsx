import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { ListCard, Section } from '../../../components/ui/layout'
import { formatShortDate } from '../../../lib/dates'
import { formatCurrency } from '../../../lib/format'
import type { Account } from '../../accounts/types'
import type { Category } from '../../categories/types'
import { MOVEMENT_TYPE_LABELS } from '../../movements/types'
import type { PlannedRow } from '../plan'

const PAGE_SIZE = 50

interface RowGroupProps {
  title: string
  hint?: string
  rows: PlannedRow[]
  startsOpen: boolean
  accounts: Map<string, Account>
  categories: Map<string, Category>
  isChosen: (row: PlannedRow) => boolean
  onChoose: (rows: PlannedRow[], chosen: boolean) => void
  onEdit: (row: PlannedRow) => void
}

export function RowGroup(props: RowGroupProps) {
  const { title, hint, rows, startsOpen, accounts, categories, isChosen, onChoose, onEdit } = props
  const [open, setOpen] = useState(startsOpen)
  const [visible, setVisible] = useState(PAGE_SIZE)
  const allChosen = rows.every(isChosen)

  return (
    <Section
      title={title}
      aside={
        <button
          type="button"
          onClick={() => (open ? onChoose(rows, !allChosen) : setOpen(true))}
          className="-mr-1 min-h-11 shrink-0 px-1 text-sm text-muted hover:text-ink"
        >
          {!open ? 'Ver' : allChosen ? 'Quitar todos' : 'Elegir todos'}
        </button>
      }
    >
      {hint && <p className="px-1 text-[13px] text-muted">{hint}</p>}
      {open && (
        <ListCard>
          {rows.slice(0, visible).map((row) => (
            <Row
              key={row.line}
              row={row}
              accounts={accounts}
              categories={categories}
              chosen={isChosen(row)}
              onChoose={(chosen) => onChoose([row], chosen)}
              onEdit={() => onEdit(row)}
            />
          ))}
        </ListCard>
      )}
      {open && rows.length > visible && (
        <Button variant="secondary" onClick={() => setVisible((count) => count + PAGE_SIZE)}>
          Mostrar más
        </Button>
      )}
    </Section>
  )
}

interface RowProps {
  row: PlannedRow
  accounts: Map<string, Account>
  categories: Map<string, Category>
  chosen: boolean
  onChoose: (chosen: boolean) => void
  onEdit: () => void
}

function Row({ row, accounts, categories, chosen, onChoose, onEdit }: RowProps) {
  const { movement, match } = row
  const account = accounts.get(movement.account_id)!
  const other = movement.transfer_account_id ? accounts.get(movement.transfer_account_id) : undefined
  const suggested = row.isEdited ? [] : row.suggestedAccountIds.map((id) => accounts.get(id)!.name)
  const isPositive = movement.type === 'ingreso' || movement.type === 'ajuste'
  const name = movement.description ?? MOVEMENT_TYPE_LABELS[movement.type]
  const detail = other
    ? `De ${account.name} a ${other.name}`
    : match
      ? `Ya está: ${match.description ?? MOVEMENT_TYPE_LABELS[match.type]}, ${formatShortDate(match.date)}`
      : suggested.length > 0
        ? `¿Fue a ${suggested.join(' o ')}? Tócalo`
        : (categories.get(movement.category_id ?? '')?.name ?? 'Sin categoría')
  const isEditable = movement.type !== 'ajuste' && (movement.type !== 'transferencia' || row.isEdited)

  const content = (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-medium">{name}</span>
        <span className="truncate text-[13px] text-muted">
          {formatShortDate(movement.date)} · {detail}
        </span>
      </span>
      <span className="tabular shrink-0 text-[15px] font-medium">
        {formatCurrency(isPositive ? movement.amount : -movement.amount, account.currency)}
      </span>
      {isEditable && <ChevronRight size={16} aria-hidden="true" className="-mx-1 shrink-0 text-muted" />}
    </>
  )
  const contentClass = 'flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pr-4 text-left'

  return (
    <li className={`flex items-stretch transition-opacity ${chosen ? '' : 'opacity-60'}`}>
      <label className="flex w-12 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          aria-label={`Importar ${name}, ${formatShortDate(movement.date)}`}
          checked={chosen}
          onChange={(event) => onChoose(event.target.checked)}
          className="size-5 accent-ink"
        />
      </label>
      {isEditable ? (
        <button type="button" onClick={onEdit} className={`${contentClass} hover:bg-sunken active:bg-sunken`}>
          {content}
        </button>
      ) : (
        <div className={contentClass}>{content}</div>
      )}
    </li>
  )
}
