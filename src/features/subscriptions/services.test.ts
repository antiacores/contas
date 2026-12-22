import { describe, expect, it } from 'vitest'
import { serviceLogo } from './services'

describe('serviceLogo', () => {
  it('reconoce un servicio sin importar mayúsculas, signos ni el plan', () => {
    expect(serviceLogo(' fitpass ')).toBe('fitpass.com')
    expect(serviceLogo('Disney Plus')).toBe('disneyplus.com')
    expect(serviceLogo('Spotify Familiar')).toBe('spotify.com')
  })

  it('elige el nombre conocido más largo', () => {
    expect(serviceLogo('Amazon Prime')).toBe('amazon.com')
    expect(serviceLogo('Amazon Prime Video')).toBe('primevideo.com')
  })

  it('busca por nombre los que no conoce', () => {
    expect(serviceLogo('Trader Joe’s & Co')).toBe('name/Trader%20Joe%E2%80%99s%20%26%20Co')
    expect(serviceLogo('Netflixo')).toBe('name/Netflixo')
  })

  it('no busca pagos que no son de una marca', () => {
    for (const name of ['', 'A', 'Renta', 'Renta del depa', 'Clase de inglés', 'Psicóloga']) {
      expect(serviceLogo(name)).toBeNull()
    }
  })
})
