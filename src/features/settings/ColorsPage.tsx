import { Check } from 'lucide-react'
import { buttonClass } from '../../components/ui/buttonClass'
import { Card, ListCard, Page, Progress, Section } from '../../components/ui/layout'
import { NEUTRAL, paletteTokens, presetName, PRESETS, type ColorChoice, type Preset } from '../../lib/colors/palette'
import { formatCurrency } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useIsDark } from '../../lib/theme'
import { ThemeField } from './components/ThemeField'
import { useColorChoice } from './useColorChoice'

// El círculo muestra el color como quedó en el modo actual, ya ajustado para leerse.
const PARTS: { key: keyof ColorChoice; label: string; shown: string }[] = [
  { key: 'background', label: 'Fondo', shown: 'bg-canvas' },
  { key: 'text', label: 'Letra', shown: 'bg-ink' },
  { key: 'accent', label: 'Botones y gráficas', shown: 'bg-accent' },
]

export function ColorsPage() {
  const { colors, choose, chooseWhileDragging } = useColorChoice()
  const { settings } = useSettings()
  const dark = useIsDark()
  const selected = presetName(colors)

  return (
    <Page title="Colores" backTo="/configuracion">
      <ThemeField />

      <Section title="Así se ve">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-muted">Ejemplo</p>
              <p className="tabular text-2xl font-semibold tracking-tight">
                {formatCurrency(12480, settings.currency)}
              </p>
            </div>
            <span className={buttonClass('primary', 'sm')}>Botón</span>
          </div>
          <Progress label="Ejemplo de avance" value={0.6} />
        </Card>
      </Section>

      <Section title="Listos para usar">
        <div className="grid grid-cols-4 gap-x-2 gap-y-4">
          {PRESETS.map((preset) => (
            <PresetButton
              key={preset.name}
              preset={preset}
              dark={dark}
              selected={preset.name === selected}
              onClick={() => choose(preset.colors)}
            />
          ))}
        </div>
      </Section>

      <Section title="A tu gusto">
        <ListCard>
          {PARTS.map(({ key, label, shown }) => (
            <li key={key}>
              <ColorRow
                label={label}
                shown={shown}
                value={(colors ?? NEUTRAL)[key]}
                onChange={(value) => chooseWhileDragging({ ...(colors ?? NEUTRAL), [key]: value })}
              />
            </li>
          ))}
        </ListCard>
        <p className="px-1 text-[13px] text-muted">
          Contas aclara u oscurece un poco cada color para que todo se lea bien, tanto en claro como en oscuro. Se
          guardan en tu cuenta y solo los ves tú.
        </p>
      </Section>
    </Page>
  )
}

interface PresetButtonProps {
  preset: Preset
  dark: boolean
  selected: boolean
  onClick: () => void
}

// Muestra los colores como quedarán en el modo actual, no como se guardan.
function PresetButton({ preset, dark, selected, onClick }: PresetButtonProps) {
  const tokens = paletteTokens(preset.colors ?? NEUTRAL, dark)
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="group flex min-w-0 flex-col items-center gap-1.5 rounded-input py-1 transition duration-200 ease-spring active:scale-95"
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: tokens['--color-canvas'], color: tokens['--color-ink'] }}
        className="relative flex size-14 items-center justify-center rounded-full text-[17px] font-semibold ring-1 ring-line-strong group-aria-pressed:ring-2 group-aria-pressed:ring-ink"
      >
        Aa
        <span
          style={{ backgroundColor: tokens['--color-accent'], color: tokens['--color-on-accent'] }}
          className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full"
        >
          {selected && <Check size={13} strokeWidth={3} />}
        </span>
      </span>
      <span className="max-w-full truncate text-[13px] text-soft group-aria-pressed:font-medium group-aria-pressed:text-ink">
        {preset.name}
      </span>
    </button>
  )
}

interface ColorRowProps {
  label: string
  shown: string
  value: string
  onChange: (value: string) => void
}

// Toda la fila abre el selector de color del teléfono o de la computadora.
function ColorRow({ label, shown, value, onChange }: ColorRowProps) {
  return (
    <label className="relative flex min-h-14 items-center justify-between gap-3 px-4 text-[15px] font-medium transition-colors hover:bg-sunken has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-muted">
      {label}
      <span aria-hidden="true" className={`size-8 rounded-full ring-1 ring-line-strong ${shown}`} />
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  )
}
