import { supabase } from '../../../lib/supabase'
import { fetchAll } from '../../../lib/fetchAll'
import type { Movement, MovementInput, MovementQuery } from '../types'

const SELECT_WITH_JOINS = `
  *,
  account:accounts!movements_account_id_fkey(name, currency, type),
  transfer_account:accounts!movements_transfer_account_id_fkey(name, currency),
  category:categories(name, color, icon),
  subscription:subscriptions(name),
  debt:debts(name)
`

// Supabase devuelve los joins anidados; esta función los "aplana"
// a los campos *_name que usa la UI, para no repetir este mapeo en cada pantalla.
function mapRow(row: any): Movement {
  return {
    ...row,
    account_name: row.account?.name,
    account_currency: row.account?.currency,
    account_type: row.account?.type,
    transfer_account_name: row.transfer_account?.name ?? null,
    transfer_account_currency: row.transfer_account?.currency ?? null,
    category_name: row.category?.name ?? null,
    category_color: row.category?.color ?? null,
    category_icon: row.category?.icon ?? null,
    subscription_name: row.subscription?.name ?? null,
    debt_name: row.debt?.name ?? null,
  }
}

export async function listMovements(filters: MovementQuery = {}): Promise<Movement[]> {
  const buildQuery = () => {
    let query = supabase
      .from('movements')
      .select(SELECT_WITH_JOINS)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id') // desempate: sin él, una fila podría repetirse o faltar entre páginas

    if (filters.type) query = query.eq('type', filters.type)
    if (filters.accountId) {
      // Una transferencia pertenece a las dos cuentas: la que envía y la que recibe.
      query = query.or(`account_id.eq.${filters.accountId},transfer_account_id.eq.${filters.accountId}`)
    }
    if (filters.dateFrom) query = query.gte('date', filters.dateFrom)
    if (filters.dateTo) query = query.lte('date', filters.dateTo)
    return query
  }

  if (filters.limit) {
    const { data, error } = await buildQuery().limit(filters.limit)
    if (error) throw error
    return (data ?? []).map(mapRow)
  }

  const rows = await fetchAll((from, to) => buildQuery().range(from, to))
  return rows.map(mapRow)
}

export async function createMovement(input: MovementInput): Promise<Movement> {
  const { data, error } = await supabase.from('movements').insert(input).select(SELECT_WITH_JOINS).single()

  if (error) throw error
  return mapRow(data)
}

export async function updateMovement(id: string, input: MovementInput): Promise<Movement> {
  const { data, error } = await supabase.from('movements').update(input).eq('id', id).select(SELECT_WITH_JOINS).single()

  if (error) throw error
  return mapRow(data)
}

export async function deleteMovement(id: string): Promise<void> {
  const { error } = await supabase.from('movements').delete().eq('id', id)
  if (error) throw error
}

const INSERT_SIZE = 500
const DELETE_SIZE = 100 // los ids viajan en la dirección, que tiene un largo máximo

export async function deleteMovements(ids: string[]): Promise<void> {
  for (let from = 0; from < ids.length; from += DELETE_SIZE) {
    const { error } = await supabase
      .from('movements')
      .delete()
      .in('id', ids.slice(from, from + DELETE_SIZE))
    if (error) throw error
  }
}

// Guarda muchos movimientos y devuelve sus ids. Todo o nada: si un grupo falla,
// quita los anteriores para no dejar la importación a medias.
export async function createMovements(inputs: MovementInput[]): Promise<string[]> {
  const ids: string[] = []
  try {
    for (let from = 0; from < inputs.length; from += INSERT_SIZE) {
      const { data, error } = await supabase
        .from('movements')
        .insert(inputs.slice(from, from + INSERT_SIZE))
        .select('id')
      if (error) throw error
      ids.push(...data.map((row) => row.id as string))
    }
  } catch (error) {
    await deleteMovements(ids)
    throw error
  }
  return ids
}
