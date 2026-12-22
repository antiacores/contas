import { describe, expect, it } from 'vitest'
import type { Movement } from '../movements/types'
import { buildCsv } from './csv'
import { toPdfText } from './pdf'
import { buildExportRows } from './rows'

const base = { account_name: 'Nómina', account_currency: 'MXN', amount: 100, tags: [], date: '2026-12-21' }
const movements = [
  {
    ...base,
    type: 'gasto',
    description: 'Café, "La Parroquia"',
    category_name: 'Restaurantes',
    note: '-mitad',
    tags: ['a', 'b'],
  },
  { ...base, type: 'transferencia', description: null, transfer_account_name: 'Ahorro', date: '2026-12-20' },
  { ...base, type: 'ajuste', description: '=1+1', amount: -5.5, date: '2026-12-19' },
] as Movement[]

const lines = (list: Movement[]) => buildCsv(buildExportRows(list, 'MXN')).split('\r\n')

describe('CSV', () => {
  it('empieza con la marca UTF-8 y los encabezados', () => {
    expect(lines([])[0]).toBe(
      '\uFEFFFecha,Tipo,Descripción,Categoría,Cuenta,Cuenta destino,Monto,Moneda,Monto recibido,Nota,Etiquetas',
    )
  })

  it('va del más antiguo al más reciente y con signo', () => {
    expect(lines(movements).slice(1, -1)).toEqual([
      `2026-12-19,Ajuste,'=1+1,,Nómina,,-5.50,MXN,,,`,
      '2026-12-20,Traspaso,Traspaso,,Nómina,Ahorro,-100.00,MXN,,,',
      '2026-12-21,Gasto,"Café, ""La Parroquia""",Restaurantes,Nómina,,-100.00,MXN,,\'-mitad,"a, b"',
    ])
  })

  it('no cambia el orden de la lista original', () => {
    buildExportRows(movements, 'MXN')
    expect(movements[0].date).toBe('2026-12-21')
  })
})

it('el PDF conserva acentos y quita lo que su fuente no puede mostrar', () => {
  expect(toPdfText('Piñata 🎉 de “Año Nuevo”…')).toBe('Piñata de "Año Nuevo"...')
})
