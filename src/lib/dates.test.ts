import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, addMonths, daysUntil, formatDayHeading, formatDueDate, today } from './dates'

beforeEach(() => {
  vi.useFakeTimers()
  // 8:30 de la noche en México; en UTC ya es 22 de diciembre.
  vi.setSystemTime(new Date('2026-12-21T20:30:00-06:00'))
})
afterEach(() => vi.useRealTimers())

describe('fechas locales', () => {
  it('hoy sigue siendo hoy por la noche', () => {
    expect(today()).toBe('2026-12-21')
  })

  it('cuenta días de calendario, no bloques de 24 horas', () => {
    expect(daysUntil('2026-12-21')).toBe(0)
    expect(daysUntil('2026-12-22')).toBe(1)
    expect(daysUntil('2026-12-19')).toBe(-2)
  })

  it('suma meses sin saltarse los meses cortos', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2026-12-30', 1)).toBe('2027-01-30')
    expect(addMonths('2028-02-29', 12)).toBe('2029-02-28')
  })

  it('suma días cruzando el año', () => {
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08')
  })

  it('describe las fechas con palabras sencillas', () => {
    expect(formatDayHeading('2026-12-21')).toBe('Hoy')
    expect(formatDayHeading('2026-12-20')).toBe('Ayer')
    expect(formatDueDate('2026-12-22')).toBe('Mañana')
    expect(formatDueDate('2026-12-18')).toBe('Venció hace 3 días')
  })
})
