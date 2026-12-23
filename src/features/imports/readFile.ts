import type { Account } from '../accounts/types'
import { readTable, type Table } from './columns'
import { decodeText, parseCsv } from './csv'
import { findOwner, readStatement } from './statement'

const MAX_ROWS = 5000

export interface ImportFile {
  table: Table
  accountId: string // la cuenta que parece ser; vacío si no se sabe
  installments: number
  internal: number
  matchesTotals: boolean | null
}

// Un problema que la persona puede entender y resolver.
export class FileError extends Error {}

export class PasswordNeeded extends Error {
  wasWrong: boolean
  constructor(wasWrong: boolean) {
    super('El archivo tiene contraseña.')
    this.wasWrong = wasWrong
  }
}

export async function readFile(bytes: ArrayBuffer, accounts: Account[], password?: string): Promise<ImportFile> {
  const start = String.fromCharCode(...new Uint8Array(bytes.slice(0, 1024)))
  // Los archivos de Excel son un zip: siempre empiezan con "PK".
  if (start.startsWith('PK')) throw new FileError('Ese es un archivo de Excel. Ábrelo y guárdalo como CSV.')
  const file = start.includes('%PDF-') ? await readPdfFile(bytes, accounts, password) : readCsvFile(bytes, accounts)
  if (file.table.rows.length > MAX_ROWS) {
    throw new FileError(`El archivo tiene más de ${MAX_ROWS.toLocaleString('es-MX')} filas. Divídelo por año.`)
  }
  return file
}

function readCsvFile(bytes: ArrayBuffer, accounts: Account[]): ImportFile {
  const table = readTable(parseCsv(decodeText(bytes)))
  if (table.rows.length === 0) throw new FileError('El archivo no tiene movimientos.')
  // Con una sola cuenta no hay nada que elegir.
  return {
    table,
    accountId: accounts.length === 1 ? accounts[0].id : '',
    installments: 0,
    internal: 0,
    matchesTotals: null,
  }
}

async function readPdfFile(bytes: ArrayBuffer, accounts: Account[], password?: string): Promise<ImportFile> {
  const { readPdf } = await import('./pdf')
  let lines
  try {
    lines = await readPdf(bytes, password)
  } catch (error) {
    if ((error as Error).name === 'PasswordException') throw new PasswordNeeded(password !== undefined)
    throw error
  }
  if (lines.length === 0) {
    throw new FileError('Ese PDF es una imagen y no se puede leer. Descarga el original desde la app de tu banco.')
  }
  const { table, installments, internal, matchesTotals } = readStatement(lines)
  if (table.rows.length === 0) throw new FileError('No encontramos movimientos en ese PDF.')

  const owner = findOwner(lines)
  const matching = accounts.filter(
    ({ bank, type }) => bank !== null && bank === owner.bank && (type === 'credito') === owner.isCredit,
  )
  return { table, accountId: matching.length === 1 ? matching[0].id : '', installments, internal, matchesTotals }
}
