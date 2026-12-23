export type AccountType = 'debito' | 'credito' | 'ahorro' | 'efectivo' | 'nomina' | 'inversion'

export interface Account {
  id: string
  user_id: string
  name: string
  bank: string | null
  type: AccountType
  color: string
  initial_balance: number
  current_balance: number // calculado en la vista accounts_with_balance, nunca se guarda directo
  credit_limit: number | null // solo aplica a type === 'credito'
  cutoff_day: number | null // día de corte; va siempre junto con due_day
  due_day: number | null // día límite de pago
  paid_through: string | null // fecha del último pago de la tarjeta que se dio por hecho
  currency: string
  position: number
  created_at: string
}

// Forma que envía el formulario al crear/editar — sin campos que gestiona la BD.
export type AccountInput = Pick<
  Account,
  'name' | 'bank' | 'type' | 'color' | 'initial_balance' | 'credit_limit' | 'cutoff_day' | 'due_day' | 'currency'
>

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  debito: 'Débito',
  credito: 'Crédito',
  ahorro: 'Ahorro',
  efectivo: 'Efectivo',
  nomina: 'Nómina',
  inversion: 'Inversión',
}
