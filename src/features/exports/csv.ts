import { EXPORT_COLUMNS, type ExportRow } from './rows'

// Excel y Sheets ejecutan como fórmula un texto que empieza con estos signos;
// el apóstrofo hace que lo traten como texto.
function escapeText(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function buildCsv(rows: ExportRow[]): string {
  const lines = rows.map((row) =>
    [
      row.date,
      escapeText(row.type),
      escapeText(row.description),
      escapeText(row.category),
      escapeText(row.account),
      escapeText(row.transferAccount),
      row.amount.toFixed(2),
      escapeText(row.currency),
      row.received?.toFixed(2) ?? '',
      escapeText(row.note),
      escapeText(row.tags),
    ].join(','),
  )
  // La marca inicial (BOM) le dice a Excel que es UTF-8; sin ella los acentos salen mal.
  return `\uFEFF${[EXPORT_COLUMNS.join(','), ...lines].join('\r\n')}\r\n`
}

export function createCsv(rows: ExportRow[]): Blob {
  return new Blob([buildCsv(rows)], { type: 'text/csv' })
}
