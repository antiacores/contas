import { movementTitle, signedAmount } from '../movements/amounts'
import { MOVEMENT_TYPE_LABELS, type Movement } from '../movements/types'

export const EXPORT_COLUMNS = [
  'Fecha',
  'Tipo',
  'Descripción',
  'Categoría',
  'Cuenta',
  'Cuenta destino',
  'Monto',
  'Moneda',
  'Monto recibido',
  'Nota',
  'Etiquetas',
] as const

export interface ExportRow {
  date: string // YYYY-MM-DD
  type: string
  description: string
  category: string
  account: string
  transferAccount: string
  amount: number // con signo, visto desde "Cuenta": lo que sale es negativo
  currency: string
  received: number | null // solo en traspasos entre monedas, en la moneda de "Cuenta destino"
  note: string
  tags: string
}

// Del más antiguo al más reciente, que es como se lee un estado de cuenta.
// La app los entrega al revés.
export function buildExportRows(movements: Movement[], defaultCurrency: string): ExportRow[] {
  return movements.toReversed().map((movement) => ({
    date: movement.date,
    type: MOVEMENT_TYPE_LABELS[movement.type],
    description: movementTitle(movement),
    category: movement.category_name ?? '',
    account: movement.account_name ?? '',
    transferAccount: movement.transfer_account_name ?? '',
    amount: signedAmount(movement),
    currency: movement.account_currency ?? defaultCurrency,
    received: movement.transfer_amount ?? null,
    note: movement.note ?? '',
    tags: movement.tags.join(', '),
  }))
}
