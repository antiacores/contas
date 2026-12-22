import { expect, it } from 'vitest'
import { getPeriodRange, shiftPeriod } from './dateRange'

it('cubre el mes completo, también en febrero', () => {
  expect(getPeriodRange({ year: 2027, month: 1 })).toEqual({ start: '2027-02-01', end: '2027-02-28' })
})

it('cubre el año completo', () => {
  expect(getPeriodRange({ year: 2026, month: null })).toEqual({ start: '2026-01-01', end: '2026-12-31' })
})

it('cruza el año al avanzar y retroceder', () => {
  expect(shiftPeriod({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 })
  expect(shiftPeriod({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 })
})
