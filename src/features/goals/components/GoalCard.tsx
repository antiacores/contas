import { Link } from 'react-router-dom'
import { Progress } from '../../../components/ui/layout'
import { daysUntil, formatLongDate } from '../../../lib/dates'
import { formatRounded } from '../../../lib/format'
import { useSettings } from '../../../lib/settings/useSettings'
import type { Goal } from '../types'

export function GoalCard({ goal }: { goal: Goal }) {
  const { settings } = useSettings()
  const ratio = goal.current_amount / goal.target_amount
  const reached = ratio >= 1
  const isLate = !reached && goal.target_date !== null && daysUntil(goal.target_date) < 0

  return (
    <Link to={`/ahorros/${goal.id}`} className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-sunken">
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[15px] font-medium">{goal.name}</span>
        <span className={`tabular shrink-0 text-sm ${reached ? 'text-success-ink' : 'text-soft'}`}>
          {reached ? 'Lo lograste' : `${Math.floor(ratio * 100)}%`}
        </span>
      </span>
      <Progress label={`Avance de ${goal.name}`} value={ratio} tone={reached ? 'success' : 'neutral'} />
      <span className="flex justify-between gap-3 text-[13px] text-muted">
        <span className="tabular">
          {formatRounded(goal.current_amount, settings.currency)} de{' '}
          {formatRounded(goal.target_amount, settings.currency)}
        </span>
        {goal.target_date && !reached && (
          <span className="truncate">{isLate ? 'Ya pasó la fecha' : formatLongDate(goal.target_date)}</span>
        )}
      </span>
    </Link>
  )
}
