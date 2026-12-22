import { supabase } from '../../../lib/supabase'
import type { Account, AccountInput } from '../types'

// Se lee de la VISTA (incluye current_balance calculado).
// Los CRUD (insert/update/delete) siguen operando sobre la TABLA base `accounts`,
// porque una vista con agregación no se puede escribir directamente.

// La vista se creó antes que el límite de crédito y no lo incluye: se lee aparte.
// Sin esto, editar una tarjeta borraba su límite.
export async function listAccounts(): Promise<Account[]> {
  const [balances, limits] = await Promise.all([
    supabase.from('accounts_with_balance').select('*').order('position', { ascending: true }),
    supabase.from('accounts').select('id, credit_limit'),
  ])

  if (balances.error) throw balances.error
  if (limits.error) throw limits.error
  const limitById = new Map(limits.data.map((row) => [row.id, row.credit_limit]))
  return balances.data.map((row) => ({ ...row, credit_limit: limitById.get(row.id) ?? null })) as Account[]
}

export async function createAccount(input: AccountInput): Promise<void> {
  const { count } = await supabase.from('accounts').select('*', { count: 'exact', head: true })

  const { error } = await supabase.from('accounts').insert({ ...input, position: count ?? 0 })
  if (error) throw error
}

export async function updateAccount(id: string, input: AccountInput): Promise<void> {
  const { error } = await supabase.from('accounts').update(input).eq('id', id)
  if (error) throw error
}

export async function deleteAccount(id: string): Promise<void> {
  const { error } = await supabase.from('accounts').delete().eq('id', id)
  if (error) throw error
}

export async function reorderAccounts(orderedIds: string[]): Promise<void> {
  const updates = orderedIds.map((id, index) => supabase.from('accounts').update({ position: index }).eq('id', id))
  const results = await Promise.all(updates)
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}
