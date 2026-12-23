import type { AccountType } from '../accounts/types'

export type MovementType = 'ingreso' | 'gasto' | 'transferencia' | 'ajuste'

export interface Movement {
  id: string
  user_id: string
  account_id: string
  transfer_account_id: string | null
  category_id: string | null
  subscription_id: string | null // se llena solo al "marcar como pagado" una suscripción
  debt_id: string | null // se llena solo al "registrar pago" de una deuda
  type: MovementType
  description: string | null
  amount: number
  transfer_amount: number | null // lo que llega en un traspaso entre monedas; null = lo mismo que amount
  note: string | null
  tags: string[]
  receipt_path: string | null // foto del comprobante; ver api/receipts.ts
  date: string
  created_at: string
  account_name?: string
  account_currency?: string // moneda de la cuenta de origen — cada movimiento se muestra en su propia moneda
  account_type?: AccountType
  transfer_account_name?: string | null
  transfer_account_currency?: string | null
  category_name?: string | null
  category_color?: string | null
  category_icon?: string | null
  subscription_name?: string | null
  debt_name?: string | null
}

export type MovementInput = Pick<
  Movement,
  | 'account_id'
  | 'transfer_account_id'
  | 'category_id'
  | 'type'
  | 'description'
  | 'amount'
  | 'transfer_amount'
  | 'note'
  | 'tags'
  | 'date'
> &
  Partial<Pick<Movement, 'receipt_path'>>

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  ingreso: 'Ingreso',
  gasto: 'Gasto',
  transferencia: 'Traspaso',
  ajuste: 'Ajuste',
}

// Todo es opcional: sin filtros se trae el historial completo.
export interface MovementQuery {
  type?: MovementType
  accountId?: string
  dateFrom?: string
  dateTo?: string
  limit?: number
}
