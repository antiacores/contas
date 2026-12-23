export type Currency = 'MXN' | 'USD' | 'EUR'
export type Language = 'es' // único idioma soportado por ahora; el campo ya existe para el futuro
export type Theme = 'claro' // único tema soportado por ahora; el campo ya existe para el futuro

export interface UserSettings {
  user_id: string
  currency: Currency
  language: Language
  theme: Theme
  // Los tres o ninguno; vacíos = los neutros de Contas.
  background_color: string | null
  text_color: string | null
  accent_color: string | null
  updated_at: string
}

export type UserSettingsInput = Omit<UserSettings, 'user_id' | 'updated_at'>

export const CURRENCY_LABELS: Record<Currency, string> = {
  MXN: 'Peso mexicano (MXN)',
  USD: 'Dólar estadounidense (USD)',
  EUR: 'Euro (EUR)',
}

export const DEFAULT_SETTINGS: UserSettingsInput = {
  currency: 'MXN',
  language: 'es',
  theme: 'claro',
  background_color: null,
  text_color: null,
  accent_color: null,
}
