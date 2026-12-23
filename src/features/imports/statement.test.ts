import { jsPDF } from 'jspdf'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extractLines } from './pdfLines'
import { findOwner, readStatement } from './statement'

// Estados de cuenta inventados, con el acomodo de los de verdad. Cada texto lleva su
// posición horizontal; un número al inicio es la altura del renglón.
type Cell = [x: number, text: string]

async function read(rows: Cell[][]) {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' })
  pdf.setFontSize(8)
  rows.forEach((cells, index) => {
    if (index > 0 && index % 50 === 0) pdf.addPage()
    for (const [x, text] of cells) pdf.text(text, x, 40 + (index % 50) * 14)
  })
  const data = new Uint8Array(pdf.output('arraybuffer'))
  const lines = await extractLines(await getDocument({ data, verbosity: 0 }).promise)
  return { ...readStatement(lines), owner: findOwner(lines) }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-20T12:00:00-06:00') })
})
afterEach(() => {
  vi.useRealTimers()
})

const CREDIT: Cell[][] = [
  [[40, 'BBVA MEXICO, S.A.']],
  [[40, 'Fecha de corte: 02-ene-2027']],
  [
    [40, 'Fecha límite de pago: 22-ene-2027'],
    [300, 'Pago mínimo: $300.00'],
  ],
  [[40, 'Monto de intereses + $50.10']],
  [[40, 'IVA de intereses y comisiones + $8.02']],
  [[40, 'Monto de comisiones + $0.00']],
  [[40, 'COMPRAS Y CARGOS DIFERIDOS A MESES SIN INTERESES']],
  [
    [40, 'Fecha de la operación'],
    [150, 'Descripción'],
    [330, 'Monto original'],
  ],
  [
    [40, '22-nov-2026'],
    [150, 'TIENDA DE MUEBLES'],
    [330, '$1,200.00'],
    [400, '$800.00'],
    [460, '$200.00'],
    [520, '2 de 6'],
  ],
  [[40, 'CARGOS,COMPRAS Y ABONOS REGULARES(NO A MESES)']],
  [
    [150, 'Descripción del movimiento'],
    [500, 'Monto'],
  ],
  [
    [40, '23-dic-2026'],
    [95, '24-dic-2026'],
    [150, 'SU PAGO GRACIAS'],
    [490, '-'],
    [500, '$1,000.00'],
  ],
  [[150, 'IVA :$ 1.00 Interes: $ 2.00 Capital:$997.00']],
  [
    [40, '28-dic-2026'],
    [95, '30-dic-2026'],
    [150, 'DLO*UBER ; Tarjeta Digital ***0000'],
    [490, '+'],
    [500, '$210.00'],
  ],
  [
    [40, '02-ene-2027'],
    [95, '03-ene-2027'],
    [150, '02 DE 06 TIENDA DE MUEBLES'],
    [490, '+'],
    [500, '$200.00'],
  ],
  [
    [150, 'Total cargos'],
    [500, '$410.00'],
  ],
  [
    [150, 'Total abonos'],
    [500, '-$1,000.00'],
  ],
]

describe('tarjeta de crédito', () => {
  it('lee cargos, pagos e intereses, y deja fuera las compras a meses', async () => {
    const { table, installments, matchesTotals, owner } = await read(CREDIT)
    expect(table.rows.map((row) => row.slice(0, 3))).toEqual([
      ['2026-12-23', 'SU PAGO GRACIAS', '-1000.00'],
      ['2026-12-28', 'UBER', '210.00'],
      ['2027-01-02', 'Intereses', '50.10'],
      ['2027-01-02', 'IVA de intereses y comisiones', '8.02'],
    ])
    expect(installments).toBe(1)
    expect(matchesTotals).toBe(true)
    expect(owner).toEqual({ bank: 'bbva', isCredit: true })
  })

  it('encuentra el monto y el concepto de un pago escrito en varios renglones', async () => {
    const { table, installments } = await read([
      [[40, 'Fecha de corte: 02-ene-2027']],
      [
        [40, '20-dic-2026'],
        [95, '21-dic-2026'],
        [150, 'PAGO INTERBANCARIO'],
      ],
      [[150, 'PAGO RECIBIDO DE: BANCO EJEMPLO']],
      [[150, 'CLAVE DE RASTREO: 0000000000']],
      [[150, 'CONCEPTO: PAGO TARJETA']],
      [
        [150, 'FECHA Y HORA DE LIQUIDACIÓN: 20/12/2026'],
        [470, '-'],
        [480, '$1,000.00'],
      ],
      [
        [40, '22-dic-2026'],
        [95, '22-dic-2026'],
        [150, 'AEROLINEA 002 de 003'],
        [470, '+'],
        [480, '$300.00'],
      ],
      [
        [40, '23-dic-2026'],
        [95, '23-dic-2026'],
        [150, 'MERCADOPAGO *PAPELERIA AAA 010101AA1MX'],
        [470, '+'],
        [480, '$41.00'],
      ],
    ])
    expect(table.rows.map((row) => row.slice(0, 3))).toEqual([
      ['2026-12-20', 'PAGO TARJETA · PAGO INTERBANCARIO', '-1000.00'],
      ['2026-12-23', 'PAPELERIA', '41.00'],
    ])
    expect(installments).toBe(1)
  })

  it('junta un pago repartido y compara el total neto', async () => {
    const day = (date: string, text: string, amount: string): Cell[] => [
      [49, date],
      [223, text],
      [520, amount],
    ]
    const { table, matchesTotals, owner } = await read([
      [[38, 'Klar Technologies']],
      [[308, 'Fecha de corte']],
      [[308, '18 dic 2026']],
      [[38, 'Pago mínimo']],
      [[38, '$1,000.00']],
      day('Fecha', 'Concepto', 'Monto'),
      day('17 noviembre 2026', 'Saldo al corte del periodo anterior', '$9,000.00'),
      day('22 noviembre 2026', 'Pago de Línea de crédito', '$-100.10'),
      day('22 noviembre 2026', 'Pago de Línea de crédito', '$-200.20'),
      day('18 diciembre 2026', 'Intereses ordinarios del periodo', '$45.00'),
      day('', 'Total de transacciones, cargos y pagos', '$-255.30'),
    ])
    expect(table.rows.map((row) => row.slice(0, 3))).toEqual([
      ['2026-11-22', 'Pago de Línea de crédito', '-300.30'],
      ['2026-12-18', 'Intereses ordinarios del periodo', '45.00'],
    ])
    expect(matchesTotals).toBe(true)
    expect(owner).toEqual({ bank: 'klar', isCredit: true })
  })

  it('en Nu, no cuenta el saldo anterior que se quita y se vuelve a poner', async () => {
    const day = (text: string, amount: string): Cell[] => [
      [48, '26 OCT 2026'],
      [108, '27 OCT 2026'],
      [200, text],
      [500, amount],
    ]
    const { table, matchesTotals } = await read([
      [[308, 'Fecha de corte: 15 NOV 2026']],
      day('Saldo revolvente | RFC: S.I.', '+$700.00'),
      day('Crédito de saldo revolvente | RFC: S.I.', '-$700.00'),
      day('Intereses ordinarios | RFC: S.I.', '+$30.00'),
      day('TIENDA | RFC: AAA010101AA1', '+$20.00'),
      day('¡Gracias por tu pago! | RFC: S.I.', '-$90.00'),
      [
        [399, 'Total de cargos'],
        [523, '$20.00'],
      ],
      [
        [399, 'Total de abonos'],
        [501, '-$790.00'],
      ],
    ])
    expect(table.rows.map((row) => row.slice(1, 3))).toEqual([
      ['Intereses ordinarios', '30.00'],
      ['TIENDA', '20.00'],
      ['¡Gracias por tu pago!', '-90.00'],
    ])
    expect(matchesTotals).toBe(true)
  })

  it('avisa si lo leído no suma los totales del banco', async () => {
    const wrong = CREDIT.map((cells) => cells.map(([x, text]): Cell => [x, text.replace('$410.00', '$999.99')]))
    expect((await read(wrong)).matchesTotals).toBe(false)
  })
})

describe('cuenta de débito', () => {
  const header: Cell[] = [
    [20, 'OPER'],
    [70, 'LIQ'],
    [105, 'DESCRIPCION'],
    [380, 'CARGOS'],
    [427, 'ABONOS'],
    [467, 'OPERACION'],
    [536, 'LIQUIDACION'],
  ]

  it('distingue cargos de abonos por su columna y completa el año', async () => {
    const { table, matchesTotals, owner } = await read([
      [[40, 'BBVA Estado de Cuenta']],
      [[40, 'Periodo DEL 05/12/2026 AL 04/01/2027']],
      header,
      [
        [17, '31/DIC'],
        [62, '29/DIC'],
        [107, 'CAFETERIA'],
        [391, '75.00'],
      ],
      [[107, 'RFC: AAA 010101AA1 06:26 AUT: 000001']],
      [
        [17, '02/ENE'],
        [62, '02/ENE'],
        [107, 'SPEI RECIBIDONUBANK'],
        [432, '320.50'],
        [478, '1,900.00'],
        [548, '900.00'],
      ],
      [
        [17, '03/ENE'],
        [62, '03/ENE'],
        [107, 'SPEI ENVIADO KLAR'],
        [385, '1,500.00'],
      ],
      [[107, '0301270pago tarjeta Referencia 0000000001']],
      [
        [17, '04/ENE'],
        [62, '04/ENE'],
        [107, 'TOTALPLAY'],
        [391, '450.00'],
      ],
      [
        [26, 'TOTAL IMPORTE CARGOS'],
        [243, '2,025.00'],
      ],
      [
        [26, 'TOTAL IMPORTE ABONOS'],
        [243, '320.50'],
      ],
    ])
    expect(table.rows).toEqual([
      ['2026-12-29', 'CAFETERIA', '', '75.00', ''],
      ['2027-01-02', 'SPEI RECIBIDO NUBANK', '', '', '320.50'],
      ['2027-01-03', 'Pago tarjeta · SPEI ENVIADO KLAR', '', '1500.00', ''],
      ['2027-01-04', 'TOTALPLAY', '', '450.00', ''],
    ])
    expect(matchesTotals).toBe(true)
    expect(owner).toEqual({ bank: 'bbva', isCredit: false })
  })

  it('sin columnas, usa los signos y no confunde el monto con el saldo', async () => {
    const { table } = await read([
      [
        [40, '10 ENE 2027'],
        [150, 'Compra 7 Eleven USD 10.00'],
        [400, '$185.00'],
        [500, '$900.00'],
      ],
      [
        [40, '11 ENE 2027'],
        [150, 'Depósito'],
        [400, '+$50.00'],
        [500, '$950.00'],
      ],
    ])
    expect(table.rows.map((row) => row.slice(0, 3))).toEqual([
      ['2027-01-10', 'Compra 7 Eleven USD 10.00', '-185.00'],
      ['2027-01-11', 'Depósito', '50.00'],
    ])
    expect(table.positiveIs).toBe('ingreso')
  })

  it('en Nu, deja fuera las Cajitas y agrega los rendimientos', async () => {
    const day = (date: string, text: string, amount: string): Cell[] => [
      [56, date],
      [136, text],
      [490, amount],
    ]
    const { table, internal, matchesTotals, owner } = await read([
      [[48, 'Cuenta Nu México']],
      [[402, 'Periodo: del 01 al 30 nov 2026']],
      [
        [58, 'Depósitos'],
        [485, '+$800.00'],
      ],
      [
        [58, 'Gastos'],
        [485, '-$350.00'],
      ],
      [
        [58, 'Dinero generado este mes'],
        [509, '$3.10'],
      ],
      day('22 NOV 2026', 'Pago a tu tarjeta de crédito Nu', '-$350.00'),
      day('22 NOV 2026', 'Retiro de Cajita: Viaje', '+$450.00'),
      day('16 NOV 2026', 'ANA EJEMPLO regalo', '+$800.00'),
      [[136, 'Depósito SPEI, Hora: 15:23:55, Recibido de BBVA MEXICO. Del cliente ANA']],
      // Nu a veces parte la fecha y la deja en dos renglones.
      [[56, '08 NOV']],
      [
        [136, 'Retiro de Cajita: Viaje'],
        [490, '+$20.00'],
      ],
      [[56, '2026']],
    ])
    expect(table.rows.map((row) => row.slice(0, 3))).toEqual([
      ['2026-11-22', 'Pago a tu tarjeta de crédito Nu', '-350.00'],
      ['2026-11-16', 'ANA EJEMPLO regalo · SPEI recibido de BBVA MEXICO', '800.00'],
      ['2026-11-30', 'Rendimientos', '3.10'],
    ])
    expect(internal).toBe(2)
    expect(matchesTotals).toBe(true)
    expect(owner).toEqual({ bank: 'nu', isCredit: false })
  })

  it('no toma por movimientos los saldos ni las fechas de pago', async () => {
    const { table, matchesTotals } = await read([
      [[40, 'Fecha de corte 10/01/2027']],
      [
        [40, '10/01/2027'],
        [150, 'Saldo final'],
        [400, '$185.00'],
      ],
      [
        [40, '01/01/2027 al 10/01/2027'],
        [400, '$185.00'],
      ],
      [
        [40, '09/01/2027'],
        [150, 'Farmacia'],
        [400, '$80.00'],
      ],
    ])
    expect(table.rows.map((row) => row[1])).toEqual(['Farmacia'])
    expect(matchesTotals).toBeNull()
  })
})
