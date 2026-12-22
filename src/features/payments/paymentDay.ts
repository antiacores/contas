import { addDays, addMonths, dayOfMonth } from '../../lib/dates'

// Día del mes en que toca pagar. Un pago del 31 cae el 28 en febrero: ahí la fecha
// sola ya no dice cuál era el día, y por eso se guarda aparte. Si la fecha no es fin
// de mes, no se recortó nada y manda la fecha.
export function paymentDay(date: string, savedDay: number | null | undefined): number {
  const day = dayOfMonth(date)
  const isMonthEnd = dayOfMonth(addDays(date, 1)) === 1
  return isMonthEnd && savedDay && savedDay > day ? savedDay : day
}

// La misma fecha de pago, tantos meses después.
export function monthsLater(date: string, months: number, savedDay: number | null | undefined): string {
  return addMonths(date, months, paymentDay(date, savedDay))
}
