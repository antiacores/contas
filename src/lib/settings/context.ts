import { createContext } from 'react'
import type { UserSettings, UserSettingsInput } from './types'

export interface SettingsContextValue {
  settings: UserSettings
  loading: boolean
  updateSettings: (input: Partial<UserSettingsInput>) => Promise<void>
}

export const SettingsContext = createContext<SettingsContextValue | undefined>(undefined)
