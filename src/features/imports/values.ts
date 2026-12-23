import { toISODate } from '../../lib/dates'
import { normalizeText } from '../../lib/text'

// Lee montos como los escriben los bancos: "$1,234.50", "-80", "(80.00)",
// "80.00-", "1.234,50". Devuelve null si no hay un número claro.
export function parseSignedAmount(text: string): number | null {
  const isNegative = /^\s*\(.*\)\s*$/.test(text) || /[-\u2212]/.test(text)
  let digits = text.replace(/[a-z$€£()+\-\u2212\s]/gi, '')
  const isDecimalComma = /^[\d.]*,\d{1,2}$/.test(digits)
  digits = isDecimalComma ? digits.replaceAll('.', '').replace(',', '.') : digits.replaceAll(',', '')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(digits)) return null
  const amount = Math.round(Number(digits) * 100) / 100
  return isNegative ? -amount || 0 : amount
}

export const MONTHS: Record<string, number> = {
  ene: 1,
  jan: 1,
  feb: 2,
  mar: 3,
  abr: 4,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  aug: 8,
  sep: 9,
  set: 9,
  oct: 10,
  nov: 11,
  dic: 12,
  dec: 12,
}

export function buildDate(year: number, month: number, day: number): string | null {
  const fullYear = year < 100 ? 2000 + year : year
  const date = new Date(fullYear, month - 1, day)
  // `Date` acepta 31 de febrero y lo mueve a marzo; aquí es un error del archivo.
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return toISODate(date)
}

export type DateOrder = 'dia' | 'mes'

const NUMERIC_DATE = /^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4}|\d{2})(?!\d)/

// En "03/04/2026" no se sabe qué va primero. Se mira todo el archivo: si alguna
// fecha solo tiene sentido con el mes primero, todas van así.
export function detectDateOrder(values: string[]): DateOrder {
  return values.some((value) => {
    const match = NUMERIC_DATE.exec(value.trim())
    return match !== null && Number(match[1]) <= 12 && Number(match[2]) > 12
  })
    ? 'mes'
    : 'dia'
}

export function parseDate(text: string, order: DateOrder): string | null {
  const value = normalizeText(text)

  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(value)
  if (iso) return buildDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))

  const numeric = NUMERIC_DATE.exec(value)
  if (numeric) {
    const [first, second, year] = numeric.slice(1).map(Number)
    return order === 'dia' ? buildDate(year, second, first) : buildDate(year, first, second)
  }

  const named = /^(\d{1,2})[\s/\-.]*(?:de )?([a-z]{3})[a-z]*[\s/\-.]*(?:de(?:l)? )?(\d{4}|\d{2})(?!\d)/.exec(value)
  if (named && MONTHS[named[2]]) return buildDate(Number(named[3]), MONTHS[named[2]], Number(named[1]))
  return null
}
