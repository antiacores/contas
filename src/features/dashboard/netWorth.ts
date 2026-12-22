import type { Account } from '../accounts/types'
import type { Goal } from '../goals/types'

type Convert = (amount: number, currency: string | null | undefined) => number

export interface NetWorth {
  available: number // cuentas que no son de crédito
  saved: number // dinero apartado en ahorros
  owed: number // lo que se debe en tarjetas, en positivo
  total: number
}

// Apartar dinero en un ahorro lo descuenta de la cuenta, pero sigue siendo tuyo:
// por eso los ahorros se vuelven a sumar al patrimonio.
export function calculateNetWorth(accounts: Account[], goals: Goal[], convert: Convert): NetWorth {
  let available = 0
  let credit = 0
  for (const account of accounts) {
    const balance = convert(account.current_balance, account.currency)
    if (account.type === 'credito') credit += balance
    else available += balance
  }
  const saved = goals.reduce((sum, goal) => sum + goal.current_amount, 0)
  return { available, saved, owed: Math.max(-credit, 0), total: available + credit + saved }
}
