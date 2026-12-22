import writeExcelFile from 'write-excel-file/browser'
import { EXPORT_COLUMNS, type ExportRow } from './rows'

const COLUMN_WIDTHS = [12, 12, 34, 20, 22, 22, 14, 10, 16, 34, 20]

// Excel guarda fechas sin zona horaria y la librería las lee en UTC: con la
// medianoche de México, el día seguiría bien pero con seis horas de más.
function toExcelDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

export async function createExcel(rows: ExportRow[]): Promise<Blob> {
  const header = EXPORT_COLUMNS.map((value) => ({ value, fontWeight: 'bold' as const }))
  const text = (value: string) => (value ? { value, type: String } : null)

  const data = rows.map((row) => [
    { value: toExcelDate(row.date), type: Date, format: 'dd/mm/yyyy' },
    text(row.type),
    text(row.description),
    text(row.category),
    text(row.account),
    text(row.transferAccount),
    { value: row.amount, type: Number, format: '#,##0.00' },
    text(row.currency),
    row.received === null ? null : { value: row.received, type: Number, format: '#,##0.00' },
    text(row.note),
    text(row.tags),
  ])

  return writeExcelFile([header, ...data], {
    sheet: 'Movimientos',
    columns: COLUMN_WIDTHS.map((width) => ({ width })),
    stickyRowsCount: 1,
  }).toBlob()
}
