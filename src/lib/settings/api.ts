import { supabase } from '../supabase'
import { DEFAULT_SETTINGS, type UserSettings, type UserSettingsInput } from './types'

export async function fetchSettings(userId: string): Promise<UserSettings> {
  const { data, error } = await supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return (data as UserSettings | null) ?? { ...DEFAULT_SETTINGS, user_id: userId, updated_at: '' }
}

// La fila se crea la primera vez que se cambia algo. En esta tabla user_id no se
// llena solo, así que siempre se envía.
export async function saveSettings(userId: string, input: Partial<UserSettingsInput>): Promise<UserSettings> {
  const { data, error } = await supabase
    .from('user_settings')
    .upsert({ ...input, user_id: userId, updated_at: new Date().toISOString() })
    .select()
    .single()

  if (error) throw error
  return data as UserSettings
}
