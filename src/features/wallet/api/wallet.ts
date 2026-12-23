import { supabase } from '../../../lib/supabase'
import type { WalletAccess, WalletCard, WalletPayment } from '../types'

// Lo que se copia en Atajos. La clave pública de Supabase no es secreta: es la misma
// que usa la app en el navegador. La secreta es la de cada persona.
export const WALLET_URL = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/register_wallet_payment`
export const WALLET_PUBLIC_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY

export async function getWalletAccess(): Promise<WalletAccess | null> {
  const { data, error } = await supabase.from('wallet_access').select('key, last_received_at').maybeSingle()
  if (error) throw error
  return data
}

export async function connectWallet(): Promise<void> {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
  const { error } = await supabase.from('wallet_access').insert({ timezone: timeZone })
  if (error) throw error
}

export async function disconnectWallet(): Promise<void> {
  const { error } = await supabase.from('wallet_access').delete().not('user_id', 'is', null)
  if (error) throw error
}

export async function listWalletCards(): Promise<WalletCard[]> {
  const { data, error } = await supabase.from('wallet_cards').select('name, account_id').order('created_at')
  if (error) throw error
  return data
}

export async function setWalletCardAccount(name: string, accountId: string): Promise<void> {
  const { error } = await supabase.from('wallet_cards').update({ account_id: accountId }).eq('name', name)
  if (error) throw error
}

export async function deleteWalletCard(name: string): Promise<void> {
  const { error } = await supabase.from('wallet_cards').delete().eq('name', name)
  if (error) throw error
}

export async function listWalletPayments(): Promise<WalletPayment[]> {
  const { data, error } = await supabase
    .from('wallet_payments')
    .select('id, card, merchant, amount, currency, date')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Anota el pago, recuerda la cuenta de su tarjeta y anota los demás que solo esperaban eso.
export async function settleWalletPayment(id: string, accountId: string, amount: number): Promise<void> {
  const { error } = await supabase.rpc('settle_wallet_payment', {
    p_payment_id: id,
    p_account_id: accountId,
    p_amount: amount,
  })
  if (error) throw error
}

export async function deleteWalletPayment(id: string): Promise<void> {
  const { error } = await supabase.from('wallet_payments').delete().eq('id', id)
  if (error) throw error
}
