import { Segmented } from '../../../components/ui/fields'
import { setThemePreference, THEME_LABELS, useThemePreference, type ThemePreference } from '../../../lib/theme'

const OPTIONS = (Object.keys(THEME_LABELS) as ThemePreference[]).map((value) => ({
  value,
  label: THEME_LABELS[value],
}))

export function ThemeField() {
  return <Segmented label="Tema" value={useThemePreference()} options={OPTIONS} onChange={setThemePreference} />
}
