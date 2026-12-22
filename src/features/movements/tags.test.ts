import { expect, it } from 'vitest'
import { frequentTags, parseTags, toggleTag } from './tags'

it('limpia las etiquetas y quita las repetidas', () => {
  expect(parseTags(' Viaje, #regalo,, viaje , Mamá, mama')).toEqual(['viaje', 'regalo', 'mamá'])
  expect(parseTags('')).toEqual([])
})

it('agrega y quita una etiqueta del texto', () => {
  expect(toggleTag('viaje', 'regalo')).toBe('viaje, regalo')
  expect(toggleTag('Viaje, regalo', 'viaje')).toBe('regalo')
})

it('propone primero las más usadas', () => {
  expect(frequentTags([{ tags: ['a'] }, { tags: ['b'] }, { tags: ['b', 'c'] }], 2)).toEqual(['b', 'a'])
})
