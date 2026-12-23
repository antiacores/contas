import { normalizeText } from '../../lib/text'

export type Field =
  | 'date'
  | 'description'
  | 'amount'
  | 'charge'
  | 'deposit'
  | 'type'
  | 'category'
  | 'account'
  | 'transferAccount'
  | 'currency'
  | 'received'
  | 'note'
  | 'tags'

export type Columns = Partial<Record<Field, number>>

// Nombres con los que Contas y los bancos suelen llamar a cada columna, del más
// preciso al más general.
const NAMES: Record<Field, string[]> = {
  date: ['fecha', 'date', 'fecha de operacion', 'fecha operacion', 'fecha de compra', 'dia'],
  description: ['descripcion', 'concepto', 'detalle', 'description', 'comercio', 'movimiento', 'referencia'],
  amount: ['monto', 'importe', 'amount', 'cantidad', 'valor'],
  charge: ['cargo', 'cargos', 'retiro', 'retiros', 'debito', 'debit'],
  deposit: ['abono', 'abonos', 'deposito', 'depositos', 'credito', 'credit'],
  type: ['tipo', 'type', 'tipo de movimiento'],
  category: ['categoria', 'category'],
  account: ['cuenta', 'account'],
  transferAccount: ['cuenta destino'],
  currency: ['moneda', 'divisa', 'currency'],
  received: ['monto recibido'],
  note: ['nota', 'notas'],
  tags: ['etiquetas'],
}

function matchHeader(row: string[]): Columns {
  // "Monto (MXN)" y "Fecha:" cuentan como "monto" y "fecha".
  const cells = row.map((cell) => normalizeText(cell.replace(/\(.*?\)|[:*$]/g, ' ')))
  const columns: Columns = {}
  for (const field of Object.keys(NAMES) as Field[]) {
    for (const name of NAMES[field]) {
      const index = cells.indexOf(name)
      if (index !== -1) {
        columns[field] = index
        break
      }
    }
  }
  return columns
}

export function hasRequiredColumns(columns: Columns): boolean {
  const hasAmount = columns.amount !== undefined || columns.charge !== undefined || columns.deposit !== undefined
  return columns.date !== undefined && hasAmount
}

export interface Table {
  header: string[]
  rows: string[][]
  columns: Columns
  isStatement?: boolean // viene de un PDF del banco
  positiveIs?: 'ingreso' | 'gasto' // cuando el archivo deja claro qué es un monto sin signo
}

const HEADER_SEARCH_ROWS = 25

// Los bancos ponen su nombre, el periodo y otros datos antes de la tabla: se
// busca la primera fila que parezca de encabezados. Si no hay, se toma la
// primera y la persona elige las columnas.
export function readTable(cells: string[][]): Table {
  let headerIndex = cells.slice(0, HEADER_SEARCH_ROWS).findIndex((row) => hasRequiredColumns(matchHeader(row)))
  if (headerIndex === -1) headerIndex = 0
  const header = cells[headerIndex] ?? []
  return { header, rows: cells.slice(headerIndex + 1), columns: matchHeader(header) }
}
