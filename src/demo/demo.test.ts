import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { addMonths } from '../lib/dates'
import { exampleData } from './data'
import { DEMO_URL, demoFetch } from './server'

// Se usa el cliente de verdad: si la app pide algo que la demo no entiende, aquí se ve.
const supabase = createClient(DEMO_URL, 'demo', { global: { fetch: demoFetch }, auth: { persistSession: false } })

async function balanceOf(id: string): Promise<number> {
  const { data } = await supabase.from('accounts_with_balance').select('*').eq('id', id).single()
  return data.current_balance
}

describe('servidor de la demo', () => {
  it('un gasto baja el saldo y trae los datos de su cuenta', async () => {
    const before = await balanceOf('efectivo')
    const { data } = await supabase
      .from('movements')
      .insert({ account_id: 'efectivo', type: 'gasto', amount: 50.1, date: '2026-12-01' })
      .select('*, account:accounts!movements_account_id_fkey(name)')
      .single()
    expect(data.account.name).toBe('Efectivo')
    expect(await balanceOf('efectivo')).toBeCloseTo(before - 50.1, 2)
  })

  it('filtra por cuenta, ordena y corta por páginas', async () => {
    const { data } = await supabase
      .from('movements')
      .select('*')
      .or('account_id.eq.dolares,transfer_account_id.eq.dolares')
      .order('date', { ascending: false })
      .order('id')
      .range(0, 3)
    expect(data).toHaveLength(4)
    expect(data!.every((row) => [row.account_id, row.transfer_account_id].includes('dolares'))).toBe(true)
    expect(data!.map((row) => row.date)).toEqual(
      data!
        .map((row) => row.date)
        .toSorted()
        .toReversed(),
    )
  })

  it('un pago no se registra dos veces', async () => {
    const { data: debt } = await supabase.from('debts_with_balance').select('*').eq('id', 'prestamo').single()
    const payment = {
      p_debt_id: debt.id,
      p_due_date: debt.next_due_date,
      p_next_date: addMonths(debt.next_due_date, 1),
      p_amount: 500,
      p_date: '2026-12-01',
      p_with_movement: true,
    }
    expect((await supabase.rpc('pay_debt', payment)).error).toBeNull()
    expect((await supabase.rpc('pay_debt', payment)).error?.code).toBe('PT409')
    const { data: after } = await supabase.from('debts_with_balance').select('*').eq('id', 'prestamo').single()
    expect(after.remaining_balance).toBe(debt.remaining_balance - 500)
  })

  it('completar un pago de Apple Pay anota los demás de esa tarjeta', async () => {
    const input = { p_payment_id: 'apple-pay-1', p_account_id: 'nomina', p_amount: 74 }
    expect((await supabase.rpc('settle_wallet_payment', input)).data).toBe(2)
    expect((await supabase.from('wallet_payments').select('*')).data).toEqual([])
  })

  it('borrar una cuenta borra sus movimientos', async () => {
    await supabase.from('accounts').delete().eq('id', 'efectivo')
    const { data } = await supabase.from('movements').select('*').eq('account_id', 'efectivo')
    expect(data).toEqual([])
  })

  it('no repite el presupuesto de una categoría', async () => {
    const { error } = await supabase.from('budgets').insert({ category_id: 'super', amount: 1 })
    expect(error?.code).toBe('23505')
  })
})

describe('datos de ejemplo', () => {
  // Se abre cualquier día: a principio de mes, a fin de mes y en febrero.
  it.each(['2027-01-01', '2027-01-31', '2027-02-28', '2027-03-15'])('el %s no hay nada en el futuro', (now) => {
    const { movements, subscriptions, debts } = exampleData(now)
    expect(movements.every(({ date }) => date <= now)).toBe(true)
    expect(movements.some(({ date }) => date === now || date > addMonths(now, -1))).toBe(true)
    expect(subscriptions.every((row) => row.next_payment_date > now)).toBe(true)
    expect(debts.every((row) => row.next_due_date > now)).toBe(true)
  })
})
