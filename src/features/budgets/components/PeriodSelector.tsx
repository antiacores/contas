import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../../../components/ui/Button'
import { formatPeriod, isCurrentOrFuture, shiftPeriod } from '../dateRange'
import type { BudgetPeriod } from '../types'

interface PeriodSelectorProps {
  period: BudgetPeriod
  onChange: (period: BudgetPeriod) => void
}

export function PeriodSelector({ period, onChange }: PeriodSelectorProps) {
  const isAnnual = period.month === null

  function toggleMode() {
    const now = new Date()
    // Al volver de un año pasado se abre diciembre: su mes más reciente.
    const month = period.year === now.getFullYear() ? now.getMonth() : 11
    onChange({ year: period.year, month: isAnnual ? month : null })
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="-ml-3 flex items-center">
        <IconButton label="Periodo anterior" onClick={() => onChange(shiftPeriod(period, -1))}>
          <ChevronLeft size={20} />
        </IconButton>
        <span
          aria-live="polite"
          className="min-w-28 text-center whitespace-nowrap min-[360px]:min-w-36 text-[15px] font-semibold"
        >
          {formatPeriod(period)}
        </span>
        <IconButton
          label="Periodo siguiente"
          onClick={() => onChange(shiftPeriod(period, 1))}
          disabled={isCurrentOrFuture(period)}
        >
          <ChevronRight size={20} />
        </IconButton>
      </div>
      <button
        type="button"
        onClick={toggleMode}
        className="min-h-10 rounded-button px-2 text-sm whitespace-nowrap transition duration-200 ease-spring active:scale-95 min-[360px]:px-3 font-medium text-muted hover:bg-line/60 hover:text-ink"
      >
        {isAnnual ? 'Ver por mes' : 'Ver el año'}
      </button>
    </div>
  )
}
