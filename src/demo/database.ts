// La base de la demo: tablas en memoria que se pierden al recargar la página.
//
// Repite en pequeño lo que en la app de verdad hace PostgreSQL. Si cambia una vista o
// una función en supabase/migrations/, se cambia también aquí.
import { exampleData } from './data'

export type Row = Record<string, any>
export type Database = Record<string, Row[]>

// Un rechazo con el mismo código que daría la base, para que la app muestre su mensaje.
export class DatabaseError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

export const db: Database = exampleData()

// Lo que la base llena sola cuando no se envía.
const DEFAULTS: Record<string, Row> = {
  accounts: { bank: null, credit_limit: null, cutoff_day: null, due_day: null, paid_through: null },
  categories: { icon: null },
  goals: { target_date: null },
  goal_contributions: { account_id: null, note: null },
  subscriptions: { category_id: null, payment_day: null, active: true },
  debts: { interest_rate: null, payment_day: null, card_id: null, active: true },
  movements: {
    transfer_account_id: null,
    category_id: null,
    subscription_id: null,
    debt_id: null,
    description: null,
    transfer_amount: null,
    note: null,
    tags: [],
    receipt_path: null,
  },
  user_settings: {
    currency: 'MXN',
    language: 'es',
    theme: 'claro',
    background_color: null,
    text_color: null,
    accent_color: null,
  },
}

// Qué pasa con una fila cuando se borra aquella a la que apunta.
const REFERENCES: { table: string; column: string; to: string; onDelete: 'borrar' | 'vaciar' }[] = [
  { table: 'budgets', column: 'category_id', to: 'categories', onDelete: 'borrar' },
  { table: 'goal_contributions', column: 'goal_id', to: 'goals', onDelete: 'borrar' },
  { table: 'goal_contributions', column: 'account_id', to: 'accounts', onDelete: 'vaciar' },
  { table: 'subscriptions', column: 'account_id', to: 'accounts', onDelete: 'borrar' },
  { table: 'subscriptions', column: 'category_id', to: 'categories', onDelete: 'vaciar' },
  { table: 'debts', column: 'account_id', to: 'accounts', onDelete: 'borrar' },
  { table: 'debt_payments', column: 'debt_id', to: 'debts', onDelete: 'borrar' },
  { table: 'movements', column: 'account_id', to: 'accounts', onDelete: 'borrar' },
  { table: 'movements', column: 'transfer_account_id', to: 'accounts', onDelete: 'vaciar' },
  { table: 'movements', column: 'category_id', to: 'categories', onDelete: 'vaciar' },
  { table: 'movements', column: 'subscription_id', to: 'subscriptions', onDelete: 'vaciar' },
  { table: 'movements', column: 'debt_id', to: 'debts', onDelete: 'vaciar' },
  { table: 'wallet_cards', column: 'account_id', to: 'accounts', onDelete: 'borrar' },
]

export function insertRow(table: string, input: Row): Row {
  if (table === 'budgets' && db.budgets.some((budget) => budget.category_id === input.category_id)) {
    throw new DatabaseError('23505', 'Ya existe')
  }
  const row = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...DEFAULTS[table], ...input }
  db[table].push(row)
  return row
}

export function deleteRows(table: string, rows: Row[]) {
  db[table] = db[table].filter((row) => !rows.includes(row))
  const ids = new Set(rows.map((row) => row.id))
  for (const { table: child, column, onDelete } of REFERENCES.filter(({ to }) => to === table)) {
    const orphans = db[child].filter((row) => ids.has(row[column]))
    if (orphans.length === 0) continue
    if (onDelete === 'borrar') deleteRows(child, orphans)
    else orphans.forEach((row) => (row[column] = null))
  }
}

// ---- Vistas: lo que se calcula y nunca se guarda ----

// Se suma en centavos: con decimales, 0.1 + 0.2 no da 0.3.
const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100

function balance(account: Row): number {
  const changes = db.movements.flatMap((movement) => {
    const amounts: number[] = []
    if (movement.account_id === account.id) {
      const isOutgoing = movement.type === 'gasto' || movement.type === 'transferencia'
      amounts.push(isOutgoing ? -movement.amount : movement.amount)
    }
    if (movement.type === 'transferencia' && movement.transfer_account_id === account.id) {
      amounts.push(movement.transfer_amount ?? movement.amount)
    }
    return amounts
  })
  const setAside = db.goal_contributions.filter((row) => row.account_id === account.id).map((row) => -row.amount)
  return sum([account.initial_balance, ...changes, ...setAside])
}

const amountsOf = (table: string, column: string, id: string) =>
  db[table].filter((row) => row[column] === id).map((row) => row.amount as number)

const remainingDebt = (debt: Row) =>
  sum([debt.total_amount, ...amountsOf('debt_payments', 'debt_id', debt.id).map((amount) => -amount)])

const findCard = (id: string | null) => db.accounts.find((account) => account.id === id && account.type === 'credito')

const VIEWS: Record<string, () => Row[]> = {
  accounts_with_balance: () => db.accounts.map((account) => ({ ...account, current_balance: balance(account) })),
  goals_with_progress: () =>
    db.goals.map((goal) => ({ ...goal, current_amount: sum(amountsOf('goal_contributions', 'goal_id', goal.id)) })),
  debts_with_balance: () =>
    db.debts.map((debt) => ({
      ...debt,
      remaining_balance: remainingDebt(debt),
      card_id: findCard(debt.card_id)?.id ?? null,
    })),
}

export function readTable(name: string): Row[] {
  const rows = VIEWS[name]?.() ?? db[name]
  if (!rows) throw new DatabaseError('42P01', `La demo no tiene la tabla ${name}`)
  return rows
}

// ---- Funciones: pagos que tocan varias tablas ----

function paySubscription(input: Row) {
  const subscription = db.subscriptions.find(
    (row) => row.id === input.p_subscription_id && row.next_payment_date === input.p_due_date,
  )
  if (!subscription) throw new DatabaseError('PT409', 'El pago ya estaba registrado')

  subscription.next_payment_date = input.p_next_date
  insertRow('movements', {
    account_id: subscription.account_id,
    category_id: subscription.category_id,
    subscription_id: subscription.id,
    type: 'gasto',
    description: input.p_description,
    amount: input.p_amount,
    date: input.p_date,
  })
}

function payDebt(input: Row) {
  const debt = db.debts.find((row) => row.id === input.p_debt_id && row.next_due_date === input.p_due_date)
  if (!debt) throw new DatabaseError('PT409', 'El pago ya estaba registrado')
  const remaining = remainingDebt(debt)
  if (input.p_amount > remaining) throw new DatabaseError('PT409', 'El pago es mayor a lo que falta')

  const card = findCard(debt.card_id)
  const payment = { debt_id: debt.id, amount: input.p_amount, date: input.p_date }
  const movement = { ...payment, account_id: debt.account_id, description: debt.name }
  insertRow('debt_payments', payment)
  // Si la deuda está en una tarjeta no es un gasto nuevo: es dinero que pasa a la tarjeta.
  if (!card) insertRow('movements', { ...movement, type: 'gasto' })
  else if (input.p_with_movement) {
    insertRow('movements', { ...movement, type: 'transferencia', transfer_account_id: card.id })
  }
  debt.next_due_date = input.p_next_date
  debt.active = debt.active && remaining > input.p_amount
}

// Guarda el gasto con la última categoría que tuvo ese comercio.
function addWalletMovement(accountId: string, payment: Row, amount: number) {
  const merchant = payment.merchant?.toLowerCase()
  const [last] = db.movements
    .filter((row) => row.type === 'gasto' && row.category_id && row.description?.toLowerCase() === merchant)
    .sort((a, b) => b.date.localeCompare(a.date))
  insertRow('movements', {
    account_id: accountId,
    category_id: last?.category_id ?? null,
    type: 'gasto',
    description: payment.merchant,
    amount,
    date: payment.date,
  })
}

function settleWalletPayment(input: Row): number {
  const account = db.accounts.find((row) => row.id === input.p_account_id)
  if (!account) throw new DatabaseError('PT409', 'Esa cuenta ya no existe')
  const payment = db.wallet_payments.find((row) => row.id === input.p_payment_id)
  if (!payment) throw new DatabaseError('PT409', 'Ese pago ya estaba anotado')

  const card = db.wallet_cards.find((row) => row.name === payment.card)
  if (card) card.account_id = account.id
  else insertRow('wallet_cards', { name: payment.card, account_id: account.id })
  addWalletMovement(account.id, payment, input.p_amount)

  // Los demás pagos de esa tarjeta, si no les falta nada más, se anotan de una vez.
  const ready = db.wallet_payments.filter(
    (row) =>
      row !== payment &&
      row.card === payment.card &&
      row.amount !== null &&
      (row.currency ?? account.currency) === account.currency,
  )
  ready.forEach((row) => addWalletMovement(account.id, row, row.amount))
  deleteRows('wallet_payments', [payment, ...ready])
  return 1 + ready.length
}

export const FUNCTIONS: Record<string, (input: Row) => unknown> = {
  pay_subscription: paySubscription,
  pay_debt: payDebt,
  settle_wallet_payment: settleWalletPayment,
}
