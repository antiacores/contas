import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { addDays, today } from '../../lib/dates'

const CONTROL =
  'min-h-12 w-full min-w-0 rounded-input bg-sunken px-4 text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-60'

interface FieldProps {
  label: string
  hint?: ReactNode
}

function FieldShell({ id, label, hint, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-soft">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, hint, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint}>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={CONTROL} {...props} />
    </FieldShell>
  )
}

type AmountFieldProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode'>

// Texto con teclado numérico en vez de type="number": acepta "1,234.50" y no
// cambia el monto por accidente al hacer scroll con el mouse encima.
export function AmountField(props: AmountFieldProps) {
  return <TextField inputMode="decimal" autoComplete="off" placeholder="0.00" {...props} />
}

export function SelectField({ label, hint, children, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint}>
      <span className="relative">
        <select
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`${CONTROL} appearance-none truncate pr-10`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted"
        />
      </span>
    </FieldShell>
  )
}

interface DateFieldProps extends FieldProps {
  value: string
  onChange: (value: string) => void
  shortcuts?: boolean // muestra "Hoy" y "Ayer" para no abrir el calendario
}

export function DateField({ label, hint, value, onChange, shortcuts = false }: DateFieldProps) {
  const id = useId()
  const options = [
    { label: 'Hoy', value: today() },
    { label: 'Ayer', value: addDays(today(), -1) },
  ]
  return (
    <FieldShell id={id} label={label} hint={hint}>
      <div className="flex gap-2">
        {shortcuts &&
          options.map((option) => (
            <Chip key={option.label} selected={value === option.value} onClick={() => onChange(option.value)}>
              {option.label}
            </Chip>
          ))}
        <input
          id={id}
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${CONTROL} flex-1 appearance-none text-left`}
        />
      </div>
    </FieldShell>
  )
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 shrink-0 rounded-input px-4 text-sm font-medium whitespace-nowrap transition duration-200 ease-spring active:scale-95 ${
        selected ? 'bg-accent text-on-accent' : 'bg-sunken text-soft hover:bg-line'
      }`}
    >
      {children}
    </button>
  )
}

interface SegmentedProps<Value extends string> {
  label: string
  value: Value
  options: { value: Value; label: string }[]
  onChange: (value: Value) => void
}

// Control de opciones excluyentes. Son radios reales: se recorren con las flechas.
export function Segmented<Value extends string>({ label, value, options, onChange }: SegmentedProps<Value>) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="relative flex rounded-button bg-line/70 p-1">
        <span
          aria-hidden="true"
          className="glass-card absolute inset-y-1 left-1 rounded-[10px] transition-transform duration-400 ease-spring"
          style={{
            width: `calc((100% - 0.5rem) / ${options.length})`,
            transform: `translateX(${options.findIndex((option) => option.value === value) * 100}%)`,
          }}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-[10px] px-2 text-sm font-medium text-soft transition-colors has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-muted"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const COLORS = [
  { value: '#817768', label: 'Topo' },
  { value: '#A89D8D', label: 'Piedra' },
  { value: '#6F8E72', label: 'Verde suave' },
  { value: '#8A9AA5', label: 'Gris azulado' },
  { value: '#C69B5B', label: 'Ámbar' },
  { value: '#A7645C', label: 'Terracota' },
]

export function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-soft">Color</legend>
      <div className="flex gap-3">
        {COLORS.map((color) => (
          <button
            key={color.value}
            type="button"
            aria-label={color.label}
            aria-pressed={value.toLowerCase() === color.value.toLowerCase()}
            onClick={() => onChange(color.value)}
            style={{ backgroundColor: color.value }}
            className="size-9 rounded-full ring-offset-2 ring-offset-canvas aria-pressed:ring-2 aria-pressed:ring-ink"
          />
        ))}
      </div>
    </fieldset>
  )
}
