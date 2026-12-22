import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Chip } from '../../../components/ui/fields'
import { CATEGORY_ICONS, resolveIcon, suggestIcon } from '../icons'
import { CategoryBadge } from './CategoryBadge'

interface IconFieldProps {
  name: string // nombre de la categoría: de ahí sale la sugerencia
  color: string
  value: string | null // null: usar el sugerido
  onChange: (value: string | null) => void
}

export function IconField({ name, color, value, onChange }: IconFieldProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const current = resolveIcon(value, name)
  const suggested = suggestIcon(name)

  function choose(icon: string | null) {
    onChange(icon)
    setOpen(false)
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-soft">Icono</legend>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full items-center gap-3 rounded-input bg-sunken px-3 py-2 text-left"
      >
        <span key={current.id} className="animate-pop">
          <CategoryBadge name={name} icon={value} color={color} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] font-medium">{current.label}</span>
          <span className="truncate text-[13px] text-muted">
            {value ? 'Elegido por ti' : suggested ? 'Sugerido por el nombre' : 'Toca para elegir otro'}
          </span>
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={id} className="mt-3 flex flex-col items-start gap-3">
          {value && suggested && (
            <Chip selected={false} onClick={() => choose(null)}>
              <span className="flex items-center gap-2">
                <suggested.Icon size={16} aria-hidden="true" />
                Usar el sugerido
              </span>
            </Chip>
          )}
          <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
            {CATEGORY_ICONS.map(({ id: iconId, label, Icon }) => (
              <button
                key={iconId}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={iconId === current.id}
                onClick={() => choose(iconId)}
                className="flex h-11 items-center justify-center rounded-input text-soft transition duration-200 ease-spring hover:bg-sunken active:scale-90 aria-pressed:bg-accent aria-pressed:text-on-accent"
              >
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </fieldset>
  )
}
