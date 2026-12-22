import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/ui/Button'
import { Segmented, SelectField } from '../../components/ui/fields'
import { Card, ListCard, Page, RowButton, Section } from '../../components/ui/layout'
import { useToast } from '../../components/ui/toast'
import { useAuth } from '../../lib/auth/useAuth'
import { errorMessage } from '../../lib/errors'
import { CURRENCY_LABELS, type Currency } from '../../lib/settings/types'
import { useSettings } from '../../lib/settings/useSettings'
import { supabase } from '../../lib/supabase'
import { setThemePreference, THEME_LABELS, useThemePreference, type ThemePreference } from '../../lib/theme'
import { EmailSheet, PasswordSheet } from './components/ProfileSheets'

const THEME_OPTIONS = (Object.keys(THEME_LABELS) as ThemePreference[]).map((value) => ({
  value,
  label: THEME_LABELS[value],
}))

export function SettingsPage() {
  const { user } = useAuth()
  const { settings, updateSettings } = useSettings()
  const theme = useThemePreference()
  const showToast = useToast()
  const [sheet, setSheet] = useState<'email' | 'password' | null>(null)
  const name = user?.user_metadata?.full_name ?? user?.user_metadata?.name

  async function handleCurrencyChange(currency: Currency) {
    try {
      await updateSettings({ currency })
      showToast('Moneda actualizada')
    } catch (err) {
      showToast(errorMessage(err, 'No se pudo cambiar la moneda'))
    }
  }

  return (
    <Page title="Configuración">
      <div className="flex items-center gap-4 px-1">
        <Avatar size={56} />
        <div className="min-w-0">
          {name && <p className="truncate text-[17px] font-semibold">{name}</p>}
          <p className="truncate text-sm text-muted">{user?.email}</p>
        </div>
      </div>

      <Section title="Apariencia">
        <Segmented label="Tema" value={theme} options={THEME_OPTIONS} onChange={setThemePreference} />
      </Section>

      <Section title="Moneda">
        <Card className="p-4">
          <SelectField
            label="Moneda principal"
            hint="En ella se muestran los totales. Cada cuenta conserva la suya."
            value={settings.currency}
            onChange={(event) => handleCurrencyChange(event.target.value as Currency)}
          >
            {(Object.keys(CURRENCY_LABELS) as Currency[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_LABELS[code]}
              </option>
            ))}
          </SelectField>
        </Card>
      </Section>

      <Section title="Acceso">
        <ListCard>
          <li>
            <RowButton title="Cambiar correo" onClick={() => setSheet('email')} />
          </li>
          <li>
            <RowButton title="Cambiar contraseña" onClick={() => setSheet('password')} />
          </li>
        </ListCard>
      </Section>

      <Button variant="secondary" onClick={() => supabase.auth.signOut()}>
        <LogOut size={18} aria-hidden="true" />
        Cerrar sesión
      </Button>

      {sheet === 'email' && <EmailSheet onClose={() => setSheet(null)} />}
      {sheet === 'password' && <PasswordSheet onClose={() => setSheet(null)} />}
    </Page>
  )
}
