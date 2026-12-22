import { useState } from 'react'
import { formatRounded } from '../../../lib/format'
import type { MonthlyTotal } from '../breakdown'

interface MonthlyFlowChartProps {
  data: MonthlyTotal[]
  currency: string
}

// Ingresos y gastos por mes. Al tocar un mes (o pasar el mouse) se leen sus
// montos arriba: sin eje de números ni ventanitas que tapen la gráfica.
export function MonthlyFlowChart({ data, currency }: MonthlyFlowChartProps) {
  const [selected, setSelected] = useState(data.length - 1)
  const max = Math.max(...data.flatMap((month) => [month.income, month.expenses]), 1)
  const month = data[selected]

  return (
    <div className="flex flex-col gap-5">
      <dl aria-live="polite" className="grid grid-cols-2 gap-3">
        <Legend swatch="bg-sand" label={`Ingresos · ${month.label}`} value={formatRounded(month.income, currency)} />
        <Legend swatch="bg-ink" label={`Gastos · ${month.label}`} value={formatRounded(month.expenses, currency)} />
      </dl>
      <div className="flex h-44 gap-1">
        {data.map((item, index) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={index === selected}
            aria-label={`${item.label}: ingresos ${formatRounded(item.income, currency)}, gastos ${formatRounded(item.expenses, currency)}`}
            onClick={() => setSelected(index)}
            onMouseEnter={() => setSelected(index)}
            className="group flex flex-1 flex-col gap-2 rounded-input px-1 pt-2 pb-1.5 transition-colors aria-pressed:bg-sunken"
          >
            <span className="flex w-full flex-1 items-end justify-center gap-0.5 border-b border-line">
              <Bar className="bg-sand" ratio={item.income / max} delay={index * 45} />
              <Bar className="bg-ink" ratio={item.expenses / max} delay={index * 45 + 60} />
            </span>
            <span className="w-full text-center text-[13px] text-muted group-aria-pressed:font-medium group-aria-pressed:text-ink">
              {item.label.slice(0, 3)}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Bar({ ratio, delay, className }: { ratio: number; delay: number; className: string }) {
  return (
    <span
      className={`animate-grow-y w-full max-w-4 transition-[height] duration-500 rounded-t-[4px] ${className}`}
      style={{ height: `${ratio * 100}%`, minHeight: ratio > 0 ? 2 : 0, animationDelay: `${delay}ms` }}
    />
  )
}

function Legend({ swatch, label, value }: { swatch: string; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-2 text-[13px] text-muted">
        <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${swatch}`} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="tabular mt-0.5 truncate text-lg font-semibold">{value}</dd>
    </div>
  )
}
