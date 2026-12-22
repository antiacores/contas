import { addDays } from '../../lib/dates'
import { monthsLater } from '../payments/paymentDay'
import type { SubscriptionFrequency } from './types'

// Calcula la siguiente fecha de pago al marcar una suscripción como pagada.
// Siempre avanza desde la fecha que tenía programada, sin importar si la
// marcaste antes o después de esa fecha — mantiene el ciclo predecible.
export function advanceDate(isoDate: string, frequency: SubscriptionFrequency, savedDay: number | null): string {
  switch (frequency) {
    case 'semanal':
      return addDays(isoDate, 7)
    case 'quincenal':
      return addDays(isoDate, 14)
    case 'mensual':
      return monthsLater(isoDate, 1, savedDay)
    case 'anual':
      return monthsLater(isoDate, 12, savedDay)
  }
}

const PAYMENTS_PER_MONTH: Record<SubscriptionFrequency, number> = {
  semanal: 52 / 12,
  quincenal: 26 / 12,
  mensual: 1,
  anual: 1 / 12,
}

// Cuánto cuesta al mes, para poder sumar suscripciones de distinta frecuencia.
export function monthlyCost(amount: number, frequency: SubscriptionFrequency): number {
  return amount * PAYMENTS_PER_MONTH[frequency]
}
