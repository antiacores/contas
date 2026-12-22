import { normalizeText } from '../../lib/text'
import type { Account } from '../accounts/types'
import type { Category } from '../categories/types'
import { receivedAmount } from '../movements/amounts'
import { parseTags } from '../movements/tags'
import type { Movement, MovementInput, MovementType } from '../movements/types'
import type { Columns, Table } from './columns'
import { detectDateOrder, parseDate, parseSignedAmount } from './values'

export interface ImportOptions {
  columns: Columns
  accountId: string // cuenta para los archivos que no traen la suya
  accountMap: Record<string, string> // nombre en el archivo → id de la cuenta elegida
  positiveIs: 'ingreso' | 'gasto'
}

export interface RowIssue {
  line: number // posición dentro de la tabla, contando desde 1
  text: string
  reason: string
}

export interface ImportPlan {
  ready: MovementInput[]
  repeated: MovementInput[] // parecen ya estar registrados
  issues: RowIssue[]
  unknownAccounts: string[]
  unknownCategories: string[]
}

const TYPES: Record<string, MovementType> = {
  gasto: 'gasto',
  cargo: 'gasto',
  retiro: 'gasto',
  compra: 'gasto',
  ingreso: 'ingreso',
  abono: 'ingreso',
  deposito: 'ingreso',
  traspaso: 'transferencia',
  transferencia: 'transferencia',
  ajuste: 'ajuste',
}

const key = (accountId: string, date: string, amount: number) => `${accountId}|${date}|${amount.toFixed(2)}`

// Cómo se ve un movimiento desde cada cuenta que toca. No se compara la
// descripción: lo que anotaste como "Café" el banco lo llama "REST LA PARROQUIA".
function movementKeys(
  movement: Pick<Movement, 'type' | 'amount' | 'transfer_amount' | 'date' | 'account_id' | 'transfer_account_id'>,
) {
  const { type, amount, date } = movement
  const sign = type === 'ingreso' || type === 'ajuste' ? 1 : -1
  const keys = [key(movement.account_id, date, amount * sign)]
  if (type === 'transferencia' && movement.transfer_account_id) {
    keys.push(key(movement.transfer_account_id, date, receivedAmount(movement)))
  }
  return keys
}

class RowError extends Error {}

export function buildPlan(
  table: Table,
  options: ImportOptions,
  accounts: Account[],
  categories: Category[],
  existing: Movement[],
): ImportPlan {
  const { columns } = options
  const accountsById = new Map(accounts.map((account) => [account.id, account]))
  const accountsByName = new Map(accounts.map((account) => [normalizeText(account.name), account]))
  const unknownAccounts = new Set<string>()
  const unknownCategories = new Set<string>()
  const plan: ImportPlan = { ready: [], repeated: [], issues: [], unknownAccounts: [], unknownCategories: [] }

  const cell = (row: string[], index: number | undefined) => (index === undefined ? '' : (row[index] ?? ''))
  // Al exportar se agrega un apóstrofo a los textos que parecen fórmula.
  const text = (row: string[], index: number | undefined) => cell(row, index).replace(/^'(?=[=+\-@])/, '')
  const dateOrder = detectDateOrder(table.rows.map((row) => cell(row, columns.date)))

  function findAccount(name: string): Account {
    const known = accountsByName.get(normalizeText(name))
    if (known) return known
    unknownAccounts.add(name)
    const chosen = accountsById.get(options.accountMap[name] ?? '')
    if (!chosen) throw new RowError(`No tienes una cuenta llamada "${name}".`)
    return chosen
  }

  function readAmount(row: string[]): number {
    if (columns.amount !== undefined) {
      const amount = parseSignedAmount(cell(row, columns.amount))
      if (!amount) throw new RowError('No tiene un monto válido.')
      return options.positiveIs === 'gasto' && columns.type === undefined ? -amount : amount
    }
    // Cargo y abono en columnas separadas: el signo lo da la columna.
    const charge = Math.abs(parseSignedAmount(cell(row, columns.charge)) ?? 0)
    const deposit = Math.abs(parseSignedAmount(cell(row, columns.deposit)) ?? 0)
    if (charge === deposit) throw new RowError('No tiene un monto válido.')
    return deposit - charge
  }

  function readRow(row: string[]): MovementInput {
    const date = parseDate(cell(row, columns.date), dateOrder)
    if (!date) throw new RowError('No tiene una fecha válida.')

    const signed = readAmount(row)
    const accountName = cell(row, columns.account)
    const account = accountName ? findAccount(accountName) : accountsById.get(options.accountId)
    if (!account) throw new RowError('Falta elegir la cuenta.')

    const currency = cell(row, columns.currency).toUpperCase()
    if (currency && currency !== account.currency) {
      throw new RowError(`Está en ${currency} y la cuenta "${account.name}" en ${account.currency}.`)
    }

    const type = TYPES[normalizeText(cell(row, columns.type))] ?? (signed > 0 ? 'ingreso' : 'gasto')
    let transferAccountId: string | null = null
    let transferAmount: number | null = null
    if (type === 'transferencia') {
      const targetName = cell(row, columns.transferAccount)
      if (!targetName) throw new RowError('El traspaso no dice a qué cuenta llega.')
      const target = findAccount(targetName)
      if (target.id === account.id) throw new RowError('El traspaso sale y llega a la misma cuenta.')
      if (target.currency !== account.currency) {
        transferAmount = Math.abs(parseSignedAmount(cell(row, columns.received)) ?? 0) || null
        if (!transferAmount) throw new RowError('El traspaso es entre monedas distintas y no dice cuánto llegó.')
      }
      transferAccountId = target.id
    }

    const categoryName = cell(row, columns.category)
    let categoryId: string | null = null
    if (categoryName && (type === 'gasto' || type === 'ingreso')) {
      const name = normalizeText(categoryName)
      categoryId = categories.find((item) => item.type === type && normalizeText(item.name) === name)?.id ?? null
      if (!categoryId) unknownCategories.add(categoryName)
    }

    return {
      type,
      amount: type === 'ajuste' ? signed : Math.abs(signed),
      account_id: account.id,
      transfer_account_id: transferAccountId,
      transfer_amount: transferAmount,
      category_id: categoryId,
      description: text(row, columns.description) || null,
      note: text(row, columns.note) || null,
      tags: parseTags(text(row, columns.tags)),
      date,
    }
  }

  // Se cuentan, no solo se buscan: si ayer tomaste dos cafés de $50 y registraste
  // uno, el otro sí es nuevo.
  const registered = new Map<string, number>()
  for (const movement of existing) {
    for (const item of movementKeys(movement)) registered.set(item, (registered.get(item) ?? 0) + 1)
  }

  table.rows.forEach((row, index) => {
    try {
      const movement = readRow(row)
      const [own] = movementKeys(movement)
      const count = registered.get(own) ?? 0
      if (count > 0) registered.set(own, count - 1)
      ;(count > 0 ? plan.repeated : plan.ready).push(movement)
    } catch (error) {
      if (!(error instanceof RowError)) throw error
      plan.issues.push({ line: index + 1, text: row.filter(Boolean).join(' · '), reason: error.message })
    }
  })

  plan.unknownAccounts = Array.from(unknownAccounts)
  plan.unknownCategories = Array.from(unknownCategories)
  return plan
}

// Si ningún monto trae signo, el archivo casi siempre es una lista de gastos
// (así entregan los suyos las tarjetas de crédito).
export function guessPositive(table: Table, columns: Columns): 'ingreso' | 'gasto' {
  if (columns.amount === undefined) return 'ingreso'
  const hasNegative = table.rows.some((row) => (parseSignedAmount(row[columns.amount!] ?? '') ?? 0) < 0)
  return hasNegative ? 'ingreso' : 'gasto'
}

export interface BalanceChange {
  account: Account
  before: number
  after: number
}

// Importar mueve los saldos; se muestra antes de guardar para notar a tiempo si
// el saldo inicial de la cuenta ya incluía estos movimientos.
export function balanceChanges(accounts: Account[], movements: MovementInput[]): BalanceChange[] {
  const changes = new Map<string, number>()
  const add = (id: string, amount: number) => changes.set(id, (changes.get(id) ?? 0) + amount)
  for (const movement of movements) {
    const { type, amount, account_id, transfer_account_id } = movement
    add(account_id, type === 'ingreso' || type === 'ajuste' ? amount : -amount)
    if (transfer_account_id) add(transfer_account_id, receivedAmount(movement))
  }
  return accounts
    .filter((account) => changes.has(account.id))
    .map((account) => ({
      account,
      before: account.current_balance,
      after: account.current_balance + changes.get(account.id)!,
    }))
}
