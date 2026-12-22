import { MONTH_NAMES, toISODate } from '../../lib/dates'
import type { Account } from '../accounts/types'
import { receivedAmount } from '../movements/amounts'
import type { Movement } from '../movements/types'
import type { GoalContribution } from '../goals/types'

type Convert = (amount: number, currency: string | null | undefined) => number

export interface NetWorthPoint {
  label: string
  total: number
}

// Recalcula el patrimonio en una fecha pasada con la misma fórmula que la vista
// accounts_with_balance. No se guarda en la base de datos: se reconstruye a
// partir del historial. Las monedas se convierten al tipo de cambio de hoy.
function netWorthAt(
  accounts: Account[],
  movements: Movement[],
  contributions: GoalContribution[],
  convert: Convert,
  cutoff: string,
): number {
  const balances = new Map(accounts.map((account) => [account.id, account.initial_balance]))
  const add = (accountId: string | null, amount: number) => {
    if (accountId && balances.has(accountId)) balances.set(accountId, balances.get(accountId)! + amount)
  }

  for (const movement of movements) {
    if (movement.date > cutoff) continue
    const isIncoming = movement.type === 'ingreso' || movement.type === 'ajuste'
    add(movement.account_id, isIncoming ? movement.amount : -movement.amount)
    if (movement.type === 'transferencia') add(movement.transfer_account_id, receivedAmount(movement))
  }

  let saved = 0
  for (const contribution of contributions) {
    if (contribution.date > cutoff) continue
    add(contribution.account_id, -contribution.amount)
    saved += contribution.amount
  }

  return accounts.reduce((total, account) => total + convert(balances.get(account.id) ?? 0, account.currency), saved)
}

// Últimos `months` cierres de mes. El mes actual se corta a hoy.
export function buildNetWorthHistory(
  accounts: Account[],
  movements: Movement[],
  contributions: GoalContribution[],
  convert: Convert,
  months = 6,
  now = new Date(),
): NetWorthPoint[] {
  return Array.from({ length: months }, (_, index) => {
    const offset = index - (months - 1)
    const cutoff = offset === 0 ? now : new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)
    return {
      label: MONTH_NAMES[cutoff.getMonth()],
      total: netWorthAt(accounts, movements, contributions, convert, toISODate(cutoff)),
    }
  })
}
