import { normalizeText } from '../../lib/text'
import type { Movement } from './types'

// Lo que llega a la otra cuenta, en la moneda de esa cuenta.
export function receivedAmount(movement: Pick<Movement, 'amount' | 'transfer_amount'>): number {
  return movement.transfer_amount ?? movement.amount
}

// Monto con su signo, visto desde una cuenta. Sin cuenta, una transferencia es
// neutra: el dinero solo cambió de lugar.
export function signedAmount(movement: Movement, accountId?: string): number {
  switch (movement.type) {
    case 'ingreso':
      return movement.amount
    case 'gasto':
      return -movement.amount
    case 'transferencia':
      return accountId && movement.transfer_account_id === accountId ? receivedAmount(movement) : -movement.amount
    case 'ajuste':
      return movement.amount // ya se guarda con su signo
  }
}

// Lo que entra a una tarjeta de crédito baja lo que se debe, pero no es dinero ganado:
// es un pago, una devolución o una bonificación.
export function isIncome(movement: Pick<Movement, 'type' | 'account_type'>): boolean {
  return movement.type === 'ingreso' && movement.account_type !== 'credito'
}

export function movementTitle(movement: Movement): string {
  if (movement.description) return movement.description
  if (movement.category_name) return movement.category_name
  if (movement.type === 'transferencia') return 'Traspaso'
  if (movement.type === 'ajuste') return 'Ajuste de saldo'
  if (movement.type === 'gasto') return 'Gasto'
  return isIncome(movement) ? 'Ingreso' : 'Abono a tarjeta'
}

type Convert = (amount: number, currency: string | null | undefined) => number

export interface CashFlow {
  income: number
  expenses: number
  net: number
}

// Transferencias, ajustes y abonos a tarjetas no cuentan: no son dinero que ganaste ni gastaste.
export function cashFlow(movements: Movement[], convert: Convert): CashFlow {
  let income = 0
  let expenses = 0
  for (const movement of movements) {
    if (isIncome(movement)) income += convert(movement.amount, movement.account_currency)
    if (movement.type === 'gasto') expenses += convert(movement.amount, movement.account_currency)
  }
  return { income, expenses, net: income - expenses }
}

// Busca en descripción, nota, etiquetas, categoría, cuenta y monto, sin importar acentos ni mayúsculas.
// Compara con el inicio de cada palabra: "cena" no debe encontrar "quincena".
export function searchMovements(movements: Movement[], text: string): Movement[] {
  const words = normalizeText(text).split(' ').filter(Boolean)
  return movements.filter((movement) => {
    const haystack = normalizeText(
      [
        movementTitle(movement),
        movement.note,
        ...movement.tags,
        movement.category_name,
        movement.account_name,
        movement.transfer_account_name,
        movement.amount.toFixed(2),
      ].join(' '),
    )
    return words.every((word) => ` ${haystack}`.includes(` ${word.replace(/^[$#]|,/g, '')}`))
  })
}

export interface MovementDay {
  date: string
  movements: Movement[]
}

// Espera la lista ya ordenada por fecha.
export function groupByDay(movements: Movement[]): MovementDay[] {
  const days: MovementDay[] = []
  for (const movement of movements) {
    const last = days.at(-1)
    if (last?.date === movement.date) last.movements.push(movement)
    else days.push({ date: movement.date, movements: [movement] })
  }
  return days
}
