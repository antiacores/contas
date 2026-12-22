import { useCallback, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/useAuth'
import { fetchOrCreateSettings, updateSettings as saveSettings } from './api'
import { SettingsContext } from './context'
import { DEFAULT_SETTINGS, type UserSettings, type UserSettingsInput } from './types'

const FALLBACK: UserSettings = { ...DEFAULT_SETTINGS, user_id: '', updated_at: '' }

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id
  const { data, isLoading } = useQuery({
    queryKey: ['settings', userId],
    queryFn: fetchOrCreateSettings,
    enabled: Boolean(userId),
  })

  const updateSettings = useCallback(
    async (input: Partial<UserSettingsInput>) => {
      const updated = await saveSettings(input)
      queryClient.setQueryData(['settings', userId], updated)
    },
    [queryClient, userId],
  )

  return (
    <SettingsContext.Provider value={{ settings: data ?? FALLBACK, loading: isLoading, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}
