import { supabase } from '../../../lib/supabase'
import { monthsLater } from '../../payments/paymentDay'
import type { Debt, DebtInput } from '../types'

const SELECT_WITH_JOINS = `*, account:accounts(name, currency)`

function mapRow(row: any): Debt {
  return {
    ...row,
    account_name: row.account?.name,
    account_currency: row.account?.currency,
  }
}

export async function listDebts(): Promise<Debt[]> {
  const { data, error } = await supabase
    .from('debts_with_balance')
    .select(SELECT_WITH_JOINS)
    .order('next_due_date', { ascending: true })

  if (error) throw error
  return (data ?? []).map(mapRow)
}

async function fetchWithBalance(id: string): Promise<Debt> {
  const { data, error } = await supabase.from('debts_with_balance').select(SELECT_WITH_JOINS).eq('id', id).single()

  if (error) throw error
  return mapRow(data)
}

export async function createDebt(input: DebtInput): Promise<Debt> {
  const { data, error } = await supabase.from('debts').insert(input).select().single()
  if (error) throw error
  return fetchWithBalance(data.id)
}

export async function updateDebt(id: string, input: DebtInput): Promise<Debt> {
  const { error } = await supabase.from('debts').update(input).eq('id', id)
  if (error) throw error
  return fetchWithBalance(id)
}

export async function deleteDebt(id: string): Promise<void> {
  const { error } = await supabase.from('debts').delete().eq('id', id)
  if (error) throw error
}

export async function toggleDebtActive(debt: Debt): Promise<Debt> {
  const { error } = await supabase.from('debts').update({ active: !debt.active }).eq('id', debt.id)
  if (error) throw error
  return fetchWithBalance(debt.id)
}

// Registra el pago, crea el gasto (o el traspaso, si la deuda está en una tarjeta), avanza la fecha un mes y, si ya no falta nada,
// marca la deuda como liquidada. Todo ocurre en una función de la base: se guarda
// completo o no se guarda.
export async function registerDebtPayment(
  debt: Debt,
  amount: number,
  date: string,
  withMovement = true,
): Promise<void> {
  const { error } = await supabase.rpc('pay_debt', {
    p_debt_id: debt.id,
    p_due_date: debt.next_due_date,
    p_next_date: monthsLater(debt.next_due_date, 1, debt.payment_day),
    p_amount: amount,
    p_date: date,
    p_with_movement: withMovement,
  })
  if (error) throw error
}
