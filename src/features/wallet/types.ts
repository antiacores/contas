import { formatCurrency } from '../../lib/format'

// La clave con la que el iPhone de la persona manda sus pagos.
export interface WalletAccess {
  key: string
  last_received_at: string | null
}

// Una tarjeta de Wallet y la cuenta de Contas que le corresponde.
export interface WalletCard {
  name: string
  account_id: string
}

// Un pago que llegó, pero le falta la cuenta, el monto o el cambio a la moneda de la cuenta.
export interface WalletPayment {
  id: string
  card: string
  merchant: string | null
  amount: number | null
  currency: string | null // vacía = la de la cuenta
  date: string
}

export function cardLabel(name: string): string {
  return name || 'Tarjeta sin nombre'
}

// Sin moneda conocida se usa la de la cuenta o, si todavía no se elige, el peso.
export function paymentAmount(payment: WalletPayment, accountCurrency = 'MXN'): string {
  return payment.amount === null ? 'Sin monto' : formatCurrency(payment.amount, payment.currency ?? accountCurrency)
}
