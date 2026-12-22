import { Card } from '../../../components/ui/layout'
import { formatFullDay, toISODate, today } from '../../../lib/dates'
import type { BudgetPeriod } from '../../budgets/types'
import type { PaymentDate } from '../schedule'

const WEEKDAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']

interface MonthGridProps {
  month: BudgetPeriod & { month: number }
  payments: PaymentDate[]
  selected: string | null
  onSelect: (date: string | null) => void
}

// El mes en cuadrícula. Solo se pueden tocar los días con pagos.
export function MonthGrid({ month: { year, month }, payments, selected, onSelect }: MonthGridProps) {
  const blanks = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  const now = today()

  return (
    <Card className="p-3 sm:p-5">
      <div aria-hidden="true" className="grid grid-cols-7 pb-1 text-center text-[13px] text-muted">
        {WEEKDAYS.map((weekday, index) => (
          <span key={index}>{weekday}</span>
        ))}
      </div>
      <div key={`${year}-${month}`} className="animate-reveal grid grid-cols-7 gap-y-1">
        {Array.from({ length: days }, (_, index) => {
          const date = toISODate(new Date(year, month, index + 1))
          const count = payments.filter((payment) => payment.date === date).length
          const isSelected = selected === date
          const isToday = date === now
          const style = index === 0 ? { gridColumnStart: blanks + 1 } : undefined
          const number = (
            <span
              className={`tabular flex size-7 items-center justify-center rounded-full text-[15px] ${
                isToday && !isSelected ? 'ring-1 ring-muted' : ''
              }`}
            >
              {index + 1}
            </span>
          )
          const cell = 'mx-auto flex h-11 w-full max-w-11 flex-col items-center justify-center gap-0.5 rounded-button'

          if (count === 0) {
            return (
              <div key={date} style={style} className={`${cell} ${date < now ? 'text-muted' : 'text-soft'}`}>
                {number}
                <span className="h-1.5" />
              </div>
            )
          }
          return (
            <button
              key={date}
              type="button"
              style={style}
              aria-pressed={isSelected}
              aria-label={`${formatFullDay(date)}, ${count} ${count === 1 ? 'pago' : 'pagos'}`}
              onClick={() => onSelect(isSelected ? null : date)}
              className={`${cell} font-semibold transition duration-200 ease-spring active:scale-90 ${
                isSelected ? 'glass-dark text-on-accent' : 'hover:bg-line/60'
              }`}
            >
              {number}
              <span aria-hidden="true" className="flex h-1.5 items-center gap-0.5">
                {Array.from({ length: Math.min(count, 3) }, (_, dot) => (
                  <span
                    key={dot}
                    className={`size-1.5 rounded-full ${
                      isSelected ? 'bg-on-accent' : date < now ? 'bg-error' : 'bg-sand'
                    }`}
                  />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}
