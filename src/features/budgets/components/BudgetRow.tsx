import { Progress } from '../../../components/ui/layout'
import { formatRounded } from '../../../lib/format'
import { useSettings } from '../../../lib/settings/useSettings'
import type { BudgetWithProgress } from '../types'

const NEAR_LIMIT = 0.85

export function BudgetRow({ budget }: { budget: BudgetWithProgress }) {
  const { settings } = useSettings()
  const ratio = budget.spent / budget.target
  const left = budget.target - budget.spent
  const isOver = left < 0
  const isNear = !isOver && ratio >= NEAR_LIMIT
  const money = (amount: number) => formatRounded(amount, settings.currency)

  return (
    <span className="flex w-full flex-col gap-2 px-4 py-3.5 text-left">
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[15px] font-medium">{budget.category_name}</span>
        <span
          className={`tabular shrink-0 text-sm ${isOver ? 'text-error-ink' : isNear ? 'text-warning-ink' : 'text-soft'}`}
        >
          {isOver ? `Te pasaste ${money(-left)}` : `Quedan ${money(left)}`}
        </span>
      </span>
      <Progress
        label={`${budget.category_name}: gastado`}
        value={ratio}
        tone={isOver ? 'error' : isNear ? 'warning' : 'neutral'}
      />
      <span className="tabular text-[13px] text-muted">
        {money(budget.spent)} de {money(budget.target)}
      </span>
    </span>
  )
}
