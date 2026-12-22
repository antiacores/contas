const DELIMITERS = [',', ';', '\t', '|']

// Muchos bancos guardan sus archivos en Windows-1252; leerlos como UTF-8
// convierte los acentos en símbolos extraños.
export function decodeText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

function parseWith(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  function endRow() {
    row.push(cell.trim())
    if (row.some((value) => value !== '')) rows.push(row)
    row = []
    cell = ''
  }

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quoted) {
      if (char !== '"') cell += char
      else if (text[index + 1] === '"') {
        cell += '"'
        index++
      } else quoted = false
    } else if (char === '"' && cell.trim() === '') {
      quoted = true
      cell = ''
    } else if (char === delimiter) {
      row.push(cell.trim())
      cell = ''
    } else if (char === '\n' || char === '\r') endRow()
    else cell += char
  }
  endRow()
  return rows
}

// El separador cambia según el banco y el país: se usa el que forma más celdas.
export function parseCsv(content: string): string[][] {
  const text = content.replace(/^\uFEFF/, '')
  const sample = text.slice(0, 20_000)
  const cells = (delimiter: string) => parseWith(sample, delimiter).reduce((sum, row) => sum + row.length - 1, 0)
  const best = DELIMITERS.map((delimiter) => ({ delimiter, count: cells(delimiter) })).reduce((a, b) =>
    b.count > a.count ? b : a,
  )
  return parseWith(text, best.delimiter)
}
