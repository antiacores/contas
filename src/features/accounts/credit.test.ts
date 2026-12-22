import { expect, it } from 'vitest'
import { creditStatus } from './credit'

it('dice cuánto queda de crédito o por cuánto se pasó', () => {
  expect(creditStatus(500, 'MXN')).toBe('Disponible $500.00')
  expect(creditStatus(0, 'MXN')).toBe('Disponible $0.00')
  expect(creditStatus(-1200.5, 'MXN')).toBe('Pasas tu límite por $1,200.50')
})
