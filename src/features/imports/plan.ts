import { daysBetween, toISODate } from '../../lib/dates'
import { normalizeText } from '../../lib/text'
import type { Account } from '../accounts/types'
import type { Category } from '../categories/types'
import { receivedAmount } from '../movements/amounts'
import { parseTags } from '../movements/tags'
import type { Movement, MovementInput, MovementType } from '../movements/types'
import type { Columns, Table } from './columns'
import { BANK_NAMES } from './statement'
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

// nuevo: falta en Contas. repetido: parece ya estar registrado. anterior: es de
// antes de dar de alta la cuenta, así que ya está dentro de su saldo inicial.
export type RowStatus = 'nuevo' | 'repetido' | 'anterior'

export interface PlannedRow {
  line: number
  movement: MovementInput
  status: RowStatus
  match?: Movement // el que ya estaba registrado
  suggestedAccountIds: string[] // cuentas propias a las que parece haber ido el dinero
  isEdited?: boolean
}

// Lo que la persona corrige de una fila al revisar.
export interface RowEdit {
  transferAccountId?: string
  categoryId?: string // vacío: sin categoría
}

export interface ImportPlan {
  rows: PlannedRow[]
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

// El banco registra un cargo varios días después de la compra. Contas guarda la
// fecha en que se pagó, así que se busca lo mismo en los días cercanos.
const MATCH_DAYS = 5

const key = (accountId: string, amount: number) => `${accountId}|${amount.toFixed(2)}`

// Cómo se ve un movimiento desde cada cuenta que toca. No se compara la
// descripción: lo que anotaste como "Café" el banco lo llama "REST LA PARROQUIA".
function movementKeys(
  movement: Pick<Movement, 'type' | 'amount' | 'transfer_amount' | 'account_id' | 'transfer_account_id'>,
) {
  const { type, amount } = movement
  const sign = type === 'ingreso' || type === 'ajuste' ? 1 : -1
  const keys = [key(movement.account_id, amount * sign)]
  if (type === 'transferencia' && movement.transfer_account_id) {
    keys.push(key(movement.transfer_account_id, receivedAmount(movement)))
  }
  return keys
}

// Empareja cada fila con un movimiento ya registrado, primero los de fecha más
// cercana. Cada uno se usa una sola vez: si ayer tomaste dos cafés de $50 y
// registraste uno, el otro sí es nuevo.
function matchRegistered(movements: MovementInput[], existing: Movement[], maxDays: number): Map<number, Movement> {
  const registered = new Map<string, { movement: Movement; used: boolean }[]>()
  for (const movement of existing) {
    for (const item of movementKeys(movement)) {
      registered.set(item, [...(registered.get(item) ?? []), { movement, used: false }])
    }
  }
  const pairs = movements.flatMap((movement, index) =>
    (registered.get(movementKeys(movement)[0]) ?? [])
      .map((candidate) => ({
        index,
        candidate,
        days: Math.abs(daysBetween(movement.date, candidate.movement.date)),
      }))
      .filter(({ days }) => days <= maxDays),
  )
  const matches = new Map<number, Movement>()
  for (const { index, candidate } of pairs.sort((a, b) => a.days - b.days)) {
    if (candidate.used || matches.has(index)) continue
    candidate.used = true
    matches.set(index, candidate.movement)
  }
  return matches
}

// ¿Qué movimientos suman justo esta cantidad? En centavos, para comparar exacto.
function findSum(candidates: Movement[], cents: number): Movement[] | null {
  if (cents === 0) return []
  for (const [index, movement] of candidates.entries()) {
    const part = Math.round(receivedAmount(movement) * 100)
    const rest = part <= cents ? findSum(candidates.slice(index + 1), cents - part) : null
    if (rest) return [movement, ...rest]
  }
  return null
}

const MAX_PAYMENTS = 12 // más combinaciones tardarían demasiado

// Un pago de tarjeta puede salir junto en el estado de cuenta y haberse hecho en
// varios traspasos. Solo se busca en pagos: en compras, dos montos redondos podrían
// sumar otro por casualidad.
function matchSplitPayments(
  movements: MovementInput[],
  matches: Map<number, Movement>,
  existing: Movement[],
  cardIds: Set<string>,
) {
  const used = new Set(matches.values())
  movements.forEach((movement, index) => {
    if (matches.has(index) || movement.type !== 'ingreso' || !cardIds.has(movement.account_id)) return
    const candidates = existing.filter(
      (item) =>
        !used.has(item) &&
        (item.type === 'ingreso' ? item.account_id : item.transfer_account_id) === movement.account_id &&
        Math.abs(daysBetween(movement.date, item.date)) <= MATCH_DAYS,
    )
    const parts = findSum(candidates.slice(0, MAX_PAYMENTS), Math.round(movement.amount * 100))
    if (!parts) return
    parts.forEach((part) => used.add(part))
    matches.set(index, parts[0])
  })
}

// Palabras con las que el banco describe la operación, no el comercio.
const GENERIC = /^(spei|su pago|pago|transferencia|traspaso|deposito|retiro|cargo|abono|compra|disposicion)\b/

// "OXXO TONALA 1234" y "Oxxo Tonalá" son el mismo comercio.
function merchantOf(description: string | null): string | null {
  const name = normalizeText((description ?? '').split(' · ')[0])
    .replace(/[^a-z ]+/g, ' ')
    .split(' ')
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .join(' ')
  return name === '' || GENERIC.test(name) ? null : name
}

// La categoría que se usó la última vez en ese comercio.
function rememberCategories(existing: Movement[]): Map<string, string> {
  const remembered = new Map<string, string>()
  for (const movement of existing.toSorted((a, b) => a.date.localeCompare(b.date))) {
    const merchant = merchantOf(movement.description)
    if (merchant && movement.category_id) remembered.set(`${movement.type}|${merchant}`, movement.category_id)
  }
  return remembered
}

// Si la cuenta empezó con dinero (o con deuda), ese saldo ya incluía lo de antes.
function isBeforeAccount(account: Account, date: string): boolean {
  return Boolean(account.initial_balance) && date < toISODate(new Date(account.created_at))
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
  const remembered = rememberCategories(existing)
  const plan: ImportPlan = { rows: [], issues: [], unknownAccounts: [], unknownCategories: [] }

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
    } else if (!categoryName) {
      categoryId = remembered.get(`${type}|${merchantOf(cell(row, columns.description))}`) ?? null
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

  const read: { line: number; movement: MovementInput }[] = []
  table.rows.forEach((row, index) => {
    try {
      read.push({ line: index + 1, movement: readRow(row) })
    } catch (error) {
      if (!(error instanceof RowError)) throw error
      plan.issues.push({ line: index + 1, text: row.filter(Boolean).join(' · '), reason: error.message })
    }
  })

  // Solo un respaldo de Contas dice el tipo de movimiento; ahí las fechas son exactas
  // y lo antiguo sí falta.
  const isBackup = columns.type !== undefined
  const matches = matchRegistered(
    read.map(({ movement }) => movement),
    existing,
    isBackup ? 0 : MATCH_DAYS,
  )
  if (!isBackup) {
    const cardIds = new Set(accounts.filter((account) => account.type === 'credito').map((account) => account.id))
    matchSplitPayments(
      read.map(({ movement }) => movement),
      matches,
      existing,
      cardIds,
    )
  }
  plan.rows = read.map(({ line, movement }, index) => {
    const match = matches.get(index)
    const isBefore = !isBackup && isBeforeAccount(accountsById.get(movement.account_id)!, movement.date)
    return {
      line,
      movement,
      match,
      status: match ? 'repetido' : isBefore ? 'anterior' : 'nuevo',
      suggestedAccountIds: suggestAccounts(movement, accounts),
    }
  })

  plan.unknownAccounts = Array.from(unknownAccounts)
  plan.unknownCategories = Array.from(unknownCategories)
  return plan
}

// Si ningún monto trae signo, el archivo casi siempre es una lista de gastos. En el
// PDF de una tarjeta de crédito lo que se compra suma y los pagos restan; en el de
// una cuenta es al revés.
export function guessPositive(table: Table, columns: Columns, account?: Account): 'ingreso' | 'gasto' {
  if (columns.amount === undefined) return 'ingreso'
  if (table.positiveIs) return table.positiveIs
  const hasNegative = table.rows.some((row) => (parseSignedAmount(row[columns.amount!] ?? '') ?? 0) < 0)
  if (!hasNegative) return 'gasto'
  return table.isStatement && account?.type === 'credito' ? 'gasto' : 'ingreso'
}

// Pagar una tarjeta propia, o mover dinero entre cuentas propias, no es un gasto ni
// un ingreso: el banco no lo sabe y la persona lo indica al revisar.
export function asTransfer(movement: MovementInput, otherAccountId: string): MovementInput {
  const isOutgoing = movement.type === 'gasto'
  return {
    ...movement,
    type: 'transferencia',
    category_id: null,
    account_id: isOutgoing ? movement.account_id : otherAccountId,
    transfer_account_id: isOutgoing ? otherAccountId : movement.account_id,
  }
}

export function applyEdit(row: PlannedRow, edit: RowEdit | undefined): PlannedRow {
  if (!edit) return row
  const movement = edit.transferAccountId
    ? asTransfer(row.movement, edit.transferAccountId)
    : { ...row.movement, category_id: edit.categoryId || null }
  return { ...row, movement, isEdited: true }
}

const TRANSFER_WORDS = /\b(spei|traspaso|transferencia|transf|pago|tdc)\b/

export function mayBeTransfer(movement: MovementInput): boolean {
  return movement.type !== 'transferencia' && TRANSFER_WORDS.test(normalizeText(movement.description ?? ''))
}

// "Pago tarjeta · SPEI ENVIADO NUBANK" parece el pago de una tarjeta Nu. Solo se
// sugiere: también se pagan tarjetas de otras personas. Si hay cuenta y tarjeta en ese
// banco salen las dos, porque a veces el dinero pasa primero por la cuenta.
function suggestAccounts(movement: MovementInput, accounts: Account[]): string[] {
  const text = normalizeText(movement.description ?? '')
  if (movement.type !== 'gasto' || !/\b(tarjeta|tdc|linea de credito)\b/.test(text)) return []
  const currency = accounts.find((account) => account.id === movement.account_id)?.currency
  const matching = accounts.filter(
    ({ id, bank, currency: own }) =>
      id !== movement.account_id && own === currency && bank !== null && BANK_NAMES[bank]?.test(text),
  )
  return matching.some((account) => account.type === 'credito') ? matching.map((account) => account.id) : []
}

// ¿La otra cuenta ya tiene anotado este mismo dinero? Entonces se contaría dos veces.
export function findOtherSide(movement: MovementInput, otherAccountId: string, existing: Movement[]): Movement | null {
  const mirrored: MovementInput = {
    ...movement,
    account_id: otherAccountId,
    type: movement.type === 'gasto' ? 'ingreso' : 'gasto',
  }
  const matches = matchRegistered([mirrored], existing, MATCH_DAYS)
  matchSplitPayments([mirrored], matches, existing, new Set([otherAccountId]))
  return matches.get(0) ?? null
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
