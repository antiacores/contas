import { useState } from 'react'
import { formatRounded } from '../../../lib/format'
import type { NetWorthPoint } from '../netWorthHistory'

interface NetWorthChartProps {
  data: NetWorthPoint[]
  currency: string
}

const HEIGHT = 100
const PADDING = 8

// Patrimonio al cierre de cada mes. La línea se estira a lo ancho con un viewBox
// de 0 a 100; los puntos son HTML para que no se deformen.
export function NetWorthChart({ data, currency }: NetWorthChartProps) {
  const [selected, setSelected] = useState(data.length - 1)
  const totals = data.map((point) => point.total)
  const min = Math.min(...totals)
  const range = Math.max(...totals) - min

  const points = data.map((point, index) => ({
    x: ((index + 0.5) / data.length) * 100,
    y: range === 0 ? HEIGHT / 2 : HEIGHT - PADDING - ((point.total - min) / range) * (HEIGHT - PADDING * 2),
  }))
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ')
  const change = data[selected].total - data[0].total

  return (
    <div className="flex flex-col gap-5">
      <div aria-live="polite">
        <p className="text-[13px] text-muted">
          {data[selected].label}
          {selected > 0 &&
            ` · ${change < 0 ? '−' : '+'}${formatRounded(Math.abs(change), currency)} desde ${data[0].label.toLowerCase()}`}
        </p>
        <p className="tabular mt-0.5 text-lg font-semibold">{formatRounded(data[selected].total, currency)}</p>
      </div>
      <div className="relative h-44">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-8">
          <svg
            viewBox={`0 0 100 ${HEIGHT}`}
            preserveAspectRatio="none"
            className="animate-reveal size-full overflow-visible"
          >
            <polyline
              points={line}
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span
            className="absolute size-3 -translate-1/2 rounded-full bg-ink ring-2 ring-surface transition-[left,top] duration-300 ease-spring"
            style={{ left: `${points[selected].x}%`, top: `${points[selected].y}%` }}
          />
        </div>
        <div className="flex h-full">
          {data.map((point, index) => (
            <button
              key={point.label}
              type="button"
              aria-pressed={index === selected}
              aria-label={`${point.label}: ${formatRounded(point.total, currency)}`}
              onClick={() => setSelected(index)}
              onMouseEnter={() => setSelected(index)}
              className="flex flex-1 items-end justify-center rounded-input pb-1.5 text-[13px] text-muted aria-pressed:font-medium aria-pressed:text-ink"
            >
              {point.label.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
