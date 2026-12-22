import { describe, expect, it } from 'vitest'
import { formatCurrency, formatRounded, parseAmount } from './format'

describe('parseAmount', () => {
  it.each([
    ['85.5', 85.5],
    ['1,234.50', 1234.5],
    ['$ 80', 80],
    ['.5', 0.5],
    ['0', 0],
  ])('lee %s', (text, expected) => {
    expect(parseAmount(text)).toBe(expected)
  })

  it.each(['', '.', 'abc', '1.2.3', '-5', '1e5'])('rechaza "%s"', (text) => {
    expect(parseAmount(text)).toBeNull()
  })
})

describe('formato de dinero', () => {
  it('nunca muestra un cero negativo', () => {
    expect(formatCurrency(-0.001, 'MXN')).toBe('$0.00')
    expect(formatRounded(-0.4, 'MXN')).toBe('$0')
  })

  it('separa miles', () => {
    expect(formatCurrency(1234.5, 'MXN')).toBe('$1,234.50')
  })
})
