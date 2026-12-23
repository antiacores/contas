import { useCallback, useEffect, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/useAuth'
import { clearColors, syncColors } from '../colors/store'
import { fetchSettings, saveSettings } from './api'
import { colorsFrom } from './colors'
import { SettingsContext } from './context'
import { DEFAULT_SETTINGS, type UserSettings, type UserSettingsInput } from './types'

const FALLBACK: UserSettings = { ...DEFAULT_SETTINGS, user_id: '', updated_at: '' }

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id
  const { data, isLoading } = useQuery({
    queryKey: ['settings', userId],
    queryFn: () => fetchSettings(userId!),
    enabled: Boolean(userId),
  })

  // Mientras carga se ven los colores guardados en el dispositivo.
  const isSignedOut = !authLoading && !userId
  useEffect(() => {
    if (isSignedOut) clearColors()
    else if (data) syncColors(colorsFrom(data))
  }, [isSignedOut, data])

  const updateSettings = useCallback(
    async (input: Partial<UserSettingsInput>) => {
      if (!userId) throw new Error('No hay sesión activa.')
      const updated = await saveSettings(userId, input)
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
