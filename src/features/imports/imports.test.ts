import { describe, expect, it } from 'vitest'
import type { Account } from '../accounts/types'
import type { Category } from '../categories/types'
import { buildCsv } from '../exports/csv'
import { buildExportRows } from '../exports/rows'
import type { Movement } from '../movements/types'
import { readTable } from './columns'
import { decodeText, parseCsv } from './csv'
import {
  applyEdit,
  balanceChanges,
  buildPlan,
  findOtherSide,
  guessPositive,
  type ImportOptions,
  type RowStatus,
} from './plan'
import { detectDateOrder, parseDate, parseSignedAmount } from './values'

const accounts = [
  { id: 'bbva', name: 'Nómina BBVA', type: 'nomina', currency: 'MXN', current_balance: 1000 },
  { id: 'nu', name: 'Nu', type: 'credito', bank: 'nu', currency: 'MXN', current_balance: 0 },
  { id: 'usd', name: 'Dólares', currency: 'USD', current_balance: 50 },
] as Account[]
const categories = [{ id: 'rest', name: 'Restaurantes', type: 'gasto' }] as Category[]

function plan(csv: string, existing: Movement[] = [], options: Partial<ImportOptions> = {}) {
  const table = readTable(parseCsv(csv))
  const result = buildPlan(
    table,
    {
      columns: table.columns,
      accountId: 'bbva',
      accountMap: {},
      positiveIs: guessPositive(table, table.columns),
      ...options,
    },
    accounts,
    categories,
    existing,
  )
  const withStatus = (status: RowStatus) => result.rows.filter((row) => row.status === status)
  return {
    ...result,
    ready: withStatus('nuevo').map((row) => row.movement),
    repeated: withStatus('repetido').map((row) => row.movement),
    earlier: withStatus('anterior').map((row) => row.movement),
  }
}

describe('montos', () => {
  it.each([
    ['$1,234.50', 1234.5],
    ['-80', -80],
    ['(80.00)', -80],
    ['80.00-', -80],
    ['MXN 1,234', 1234],
    ['1.234,50', 1234.5],
    ['12,5', 12.5],
    ['1,234,567.89', 1234567.89],
    ['1.234.567,89', 1234567.89],
  ])('lee %s', (text, expected) => expect(parseSignedAmount(text)).toBe(expected))

  it.each(['', '-', 'N/A', '1.2.3'])('rechaza "%s"', (text) => expect(parseSignedAmount(text)).toBeNull())
})

describe('fechas', () => {
  it.each([
    ['2026-12-21', '2026-12-21'],
    ['21/12/2026', '2026-12-21'],
    ['5-1-26', '2026-01-05'],
    ['15/ENE/2026', '2026-01-15'],
    ['3 de septiembre de 2026', '2026-09-03'],
    ['21/12/2026 18:45', '2026-12-21'],
  ])('lee %s', (text, expected) => expect(parseDate(text, 'dia')).toBe(expected))

  it.each(['31/02/2026', 'ayer', '', '12/2026'])('rechaza "%s"', (text) => expect(parseDate(text, 'dia')).toBeNull())

  it('reconoce los archivos con el mes primero', () => {
    const order = detectDateOrder(['03/04/2026', '03/25/2026'])
    expect(parseDate('03/04/2026', order)).toBe('2026-03-04')
  })
})

describe('archivo', () => {
  it('respeta comillas, saltos de línea y separadores', () => {
    expect(parseCsv('a;b\r\n"uno; ""dos""\ntres";4\r\n')).toEqual([
      ['a', 'b'],
      ['uno; "dos"\ntres', '4'],
    ])
  })

  it('lee los acentos de archivos de Windows', () => {
    expect(decodeText(new Uint8Array([0x4e, 0xf3, 0x6d]).buffer)).toBe('Nóm')
  })
})

describe('importar', () => {
  it('lee un estado de cuenta con datos antes de la tabla, cargos y abonos', () => {
    const { ready, issues } = plan(
      'Banco Ejemplo\nPeriodo,01/12/2026\nFecha,Concepto,Cargos,Abonos,Saldo\n01/12/2026,OXXO,"1,050.00",,500\n02/12/2026,SPEI,,200.00,700\n,Total,,,\n',
    )
    expect(ready.map(({ type, amount, date }) => [type, amount, date])).toEqual([
      ['gasto', 1050, '2026-12-01'],
      ['ingreso', 200, '2026-12-02'],
    ])
    expect(issues).toHaveLength(1)
  })

  it('sin signos, asume que son gastos', () => {
    expect(plan('Fecha,Descripción,Importe\n01/12/2026,Uber,80').ready[0].type).toBe('gasto')
  })

  it('aparta lo que ya existe, contando cuántas veces', () => {
    const existing = [{ type: 'gasto', account_id: 'bbva', date: '2026-12-01', amount: 50 }] as Movement[]
    const { ready, repeated } = plan('Fecha,Monto\n2026-12-01,-50\n2026-12-01,-50', existing)
    expect([ready.length, repeated.length]).toEqual([1, 1])
  })

  it('reconoce lo ya anotado aunque el banco lo registre días después', () => {
    const existing = [
      { type: 'gasto', account_id: 'bbva', date: '2026-12-04', amount: 50, description: 'Pan' },
      { type: 'gasto', account_id: 'bbva', date: '2026-12-01', amount: 50, description: 'Café' },
    ] as Movement[]
    const { rows } = plan('Fecha,Monto\n2026-12-03,-50\n2026-12-04,-50\n2026-12-20,-50', existing)
    // Primero el de la misma fecha; el otro queda para la fila que sigue más cerca.
    expect(rows.map((row) => row.match?.description)).toEqual(['Café', 'Pan', undefined])
  })

  it('aparta lo que ya estaba en el saldo inicial de la cuenta', () => {
    const [bbva] = accounts
    Object.assign(bbva, { initial_balance: 500, created_at: '2026-12-10T18:00:00-06:00' })
    const { ready, earlier } = plan('Fecha,Monto\n2026-12-09,-1\n2026-12-10,-2')
    expect([ready.length, earlier.length]).toEqual([1, 1])
    Object.assign(bbva, { initial_balance: 0 })
    expect(plan('Fecha,Monto\n2026-12-09,-1').earlier).toHaveLength(0)
  })

  it('recuerda la categoría que se usó en el mismo comercio', () => {
    const existing = [
      {
        type: 'gasto',
        account_id: 'nu',
        date: '2026-11-01',
        amount: 9,
        description: 'Café Lulú 12',
        category_id: 'rest',
      },
    ] as Movement[]
    const { ready } = plan('Fecha,Descripción,Monto\n2026-12-01,CAFE LULU CENTRO,-5\n2026-12-01,OTRO,-6', existing)
    expect(ready.map((movement) => movement.category_id)).toEqual(['rest', null])
  })

  it('reconoce un pago de tarjeta hecho en varios traspasos', () => {
    const transfer = { type: 'transferencia', account_id: 'bbva', transfer_account_id: 'nu', date: '2026-12-02' }
    const existing = [400, 150.25, 900].map((amount) => ({ ...transfer, amount })) as Movement[]
    const csv = 'Fecha,Monto\n2026-12-02,1450.25\n2026-12-02,700\n2026-12-02,-1'
    const { repeated, ready } = plan(csv, existing, { accountId: 'nu' })
    expect(repeated.map((movement) => movement.amount)).toEqual([1450.25])
    expect(ready.map((movement) => movement.amount)).toEqual([700, 1])
  })

  it('sugiere la tarjeta que se pagó y la convierte en traspaso', () => {
    const { rows } = plan('Fecha,Descripción,Monto\n2026-12-01,Pago tarjeta · SPEI ENVIADO NUBANK,-300')
    expect(rows[0].suggestedAccountIds).toEqual(['nu'])
    const { movement } = applyEdit(rows[0], { transferAccountId: 'nu' })
    expect(movement).toMatchObject({
      type: 'transferencia',
      account_id: 'bbva',
      transfer_account_id: 'nu',
      amount: 300,
    })

    const payment = { type: 'ingreso', account_id: 'nu', date: '2026-12-02', amount: 300 } as Movement
    expect(findOtherSide(rows[0].movement, 'nu', [payment])).toBe(payment)
    expect(findOtherSide(rows[0].movement, 'nu', [])).toBeNull()
  })

  it('en el PDF de una tarjeta, lo que suma es gasto', () => {
    const table = {
      header: [],
      rows: [
        ['2026-12-01', 'A', '5'],
        ['2026-12-01', 'B', '-9'],
      ],
      columns: { amount: 2 },
    }
    const statement = { ...table, isStatement: true }
    expect(guessPositive(statement, table.columns, accounts[1])).toBe('gasto')
    expect(guessPositive(statement, table.columns, accounts[0])).toBe('ingreso')
  })

  it('reconoce en la cuenta que recibe un traspaso ya registrado', () => {
    const existing = [
      { type: 'transferencia', account_id: 'nu', transfer_account_id: 'bbva', date: '2026-12-01', amount: 50 },
    ] as Movement[]
    expect(plan('Fecha,Monto\n2026-12-01,50\n2026-12-02,-1', existing).repeated).toHaveLength(1)
  })

  it('no mezcla monedas ni inventa cuentas', () => {
    const csv = 'Fecha,Monto,Cuenta,Moneda\n2026-12-01,-5,Dólares,MXN\n2026-12-01,-5,Otra,MXN'
    expect(plan(csv).ready).toHaveLength(0)
    expect(plan(csv).unknownAccounts).toEqual(['Otra'])
    expect(plan(csv, [], { accountMap: { Otra: 'nu' } }).ready[0].account_id).toBe('nu')
  })

  it('lo que Contas exporta se puede volver a importar igual', () => {
    const base = {
      account_id: 'bbva',
      account_name: 'Nómina BBVA',
      account_currency: 'MXN',
      tags: [],
      date: '2026-12-01',
    }
    const movements = [
      {
        ...base,
        type: 'gasto',
        amount: 95,
        description: 'Café, "rico"',
        category_id: 'rest',
        category_name: 'Restaurantes',
        note: '-10% de descuento',
        tags: ['viaje', 'regalo'],
      },
      { ...base, type: 'ajuste', amount: -5, description: '=1' },
      {
        ...base,
        type: 'transferencia',
        amount: 10,
        description: 'X',
        transfer_account_id: 'nu',
        transfer_account_name: 'Nu',
      },
      { ...base, type: 'ingreso', amount: 7, description: 'Y' },
      {
        ...base,
        type: 'transferencia',
        amount: 1820,
        transfer_amount: 100,
        description: 'Z',
        transfer_account_id: 'usd',
        transfer_account_name: 'Dólares',
      },
    ] as Movement[]
    const csv = buildCsv(buildExportRows(movements, 'MXN'))

    expect(plan(csv).ready.toReversed()).toEqual(
      movements.map(
        ({ type, amount, transfer_amount, note, tags, description, date, category_id, transfer_account_id }) => ({
          type,
          amount,
          description,
          note: note ?? null,
          tags,
          date,
          account_id: 'bbva',
          category_id: category_id ?? null,
          transfer_account_id: transfer_account_id ?? null,
          transfer_amount: transfer_amount ?? null,
        }),
      ),
    )
    expect(plan(csv, movements).repeated).toHaveLength(5)
  })

  it('anticipa el saldo de cada cuenta', () => {
    const { ready } = plan(
      'Fecha,Monto,Tipo,Cuenta,Cuenta destino\n2026-12-01,-100,Traspaso,Nómina BBVA,Nu\n2026-12-01,-50,Gasto,Nómina BBVA,',
    )
    expect(balanceChanges(accounts, ready).map(({ account, after }) => [account.id, after])).toEqual([
      ['bbva', 850],
      ['nu', 100],
    ])
  })
})
