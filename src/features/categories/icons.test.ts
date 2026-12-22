import { describe, expect, it } from 'vitest'
import { CATEGORY_ICONS, resolveIcon, suggestIcon } from './icons'
import { SUGGESTED_CATEGORIES } from './types'

describe('iconos de las categorías', () => {
  it('sugiere sin que importen acentos, mayúsculas ni plurales', () => {
    expect(suggestIcon('EDUCACIÓN')?.id).toBe('graduation-cap')
    expect(suggestIcon('Snacks')?.id).toBe('cookie')
    expect(suggestIcon('Comisiones')?.id).toBe('receipt')
    expect(suggestIcon('Intereses')?.id).toBe('percent')
    expect(suggestIcon('Viajes')?.id).toBe('plane')
  })

  it('manda la primera palabra conocida, y dos palabras juntas antes que una', () => {
    expect(suggestIcon('Seguro del coche')?.id).toBe('shield')
    expect(suggestIcon('Mi perro')?.id).toBe('paw')
    expect(suggestIcon('Uber Eats')?.id).toBe('utensils')
    expect(suggestIcon('Uber')?.id).toBe('car')
  })

  it('compara palabras completas: "Gastos" no es gas', () => {
    expect(suggestIcon('Gastos')).toBeUndefined()
    expect(suggestIcon('')).toBeUndefined()
  })

  it('el elegido manda sobre el sugerido, y siempre hay uno que mostrar', () => {
    expect(resolveIcon('star', 'Ropa').id).toBe('star')
    expect(resolveIcon(null, 'Ropa').id).toBe('shirt')
    expect(resolveIcon('uno-que-ya-no-existe', 'Ropa').id).toBe('shirt')
    expect(resolveIcon(null, 'Xyz').id).toBe('tag')
  })

  it('todas las categorías iniciales tienen sugerencia', () => {
    expect(SUGGESTED_CATEGORIES.filter(({ name }) => !suggestIcon(name))).toEqual([])
  })

  it('no repite identificadores ni palabras', () => {
    const ids = CATEGORY_ICONS.map((option) => option.id)
    const words = CATEGORY_ICONS.flatMap((option) => option.words.split(', '))
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([])
    expect(words.filter((word, index) => words.indexOf(word) !== index)).toEqual([])
  })
})
