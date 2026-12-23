// Fechas "de calendario" (YYYY-MM-DD), siempre en la hora local del usuario.
//
// Nunca usar `toISOString()` para obtener el día: convierte a UTC, y en México
// después de las 6 de la tarde ya devuelve la fecha de mañana.

export function toISODate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function parseISODate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`)
}

export function today(): string {
  return toISODate(new Date())
}

export function dayOfMonth(isoDate: string): number {
  return parseISODate(isoDate).getDate()
}

export function addDays(isoDate: string, days: number): string {
  const date = parseISODate(isoDate)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

// Suma meses respetando el fin de mes: 31 de enero + 1 mes = 28 de febrero,
// no 3 de marzo como haría `setMonth` por sí solo.
// `day` es el día que se busca, por si la fecha ya venía recortada.
export function addMonths(isoDate: string, months: number, day = dayOfMonth(isoDate)): string {
  const date = parseISODate(isoDate)
  const lastDay = new Date(date.getFullYear(), date.getMonth() + months + 1, 0)
  return toISODate(new Date(lastDay.getFullYear(), lastDay.getMonth(), Math.min(day, lastDay.getDate())))
}

export function daysBetween(from: string, to: string): number {
  // Math.round absorbe la hora de diferencia en los cambios de horario.
  return Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000)
}

export function daysUntil(isoDate: string): number {
  return daysBetween(today(), isoDate)
}

export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

const shortFormatter = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' })
const longFormatter = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
const weekdayFormatter = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

export function formatShortDate(isoDate: string): string {
  return shortFormatter.format(parseISODate(isoDate))
}

// "21/12/2026": para documentos, donde el año siempre debe verse.
export function formatNumericDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('/')
}

export function formatLongDate(isoDate: string): string {
  return longFormatter.format(parseISODate(isoDate))
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// "Miércoles, 23 de diciembre".
export function formatFullDay(isoDate: string): string {
  return capitalize(weekdayFormatter.format(parseISODate(isoDate)))
}

// "Hoy", "Ayer" o "Lunes, 14 de diciembre" (con año si no es el actual).
export function formatDayHeading(isoDate: string): string {
  const days = daysUntil(isoDate)
  if (days === 0) return 'Hoy'
  if (days === -1) return 'Ayer'
  const date = parseISODate(isoDate)
  const label = capitalize(weekdayFormatter.format(date))
  return date.getFullYear() === new Date().getFullYear() ? label : `${label} de ${date.getFullYear()}`
}

// "Hoy", "Mañana", "En 5 días", "Venció ayer", "Venció hace 3 días".
export function formatDueDate(isoDate: string): string {
  const days = daysUntil(isoDate)
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  if (days === -1) return 'Venció ayer'
  if (days < 0) return `Venció hace ${-days} días`
  return `En ${days} días`
}
