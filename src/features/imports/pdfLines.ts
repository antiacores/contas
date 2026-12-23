import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { Line, Word } from './statement'

interface Piece {
  text: string
  x: number
  right: number
  y: number
  size: number
}

// Un PDF no tiene filas ni columnas, solo textos puestos en un lugar de la hoja.
// Aquí se juntan los que están a la misma altura, de arriba abajo.
export async function extractLines(document: PDFDocumentProxy): Promise<Line[]> {
  const lines: Line[] = []
  for (let number = 1; number <= document.numPages; number++) {
    const page = await document.getPage(number)
    const { items } = await page.getTextContent()
    const pieces: Piece[] = []
    for (const item of items) {
      if (!('str' in item) || item.str.trim() === '') continue
      const [, slant, , , x, y] = item.transform as number[]
      if (Math.abs(slant) > 0.01) continue // texto girado: avisos al margen
      pieces.push({ text: item.str, x, right: x + item.width, y, size: item.height || 8 })
    }
    lines.push(...groupByHeight(pieces).map(toWords))
  }
  return lines
}

function groupByHeight(pieces: Piece[]): Piece[][] {
  const rows: Piece[][] = []
  for (const piece of pieces.toSorted((a, b) => b.y - a.y)) {
    const row = rows.at(-1)
    if (row && Math.abs(row[0].y - piece.y) < Math.min(row[0].size, piece.size) * 0.45) row.push(piece)
    else rows.push([piece])
  }
  return rows.map((row) => row.toSorted((a, b) => a.x - b.x))
}

// Separa en palabras y calcula dónde está cada una; la posición dice si un monto
// está bajo "Cargos" o bajo "Abonos".
function toWords(pieces: Piece[]): Line {
  const words: Word[] = []
  let previous: Piece | undefined
  for (const piece of pieces) {
    // Algunos bancos imprimen dos veces el mismo texto para que se vea en negritas.
    if (previous?.text === piece.text && Math.abs(previous.x - piece.x) < 1.5) continue
    const charWidth = (piece.right - piece.x) / piece.text.length
    for (const match of piece.text.matchAll(/\S+/g)) {
      const x = piece.x + match.index * charWidth
      const word = { text: match[0], x, right: x + match[0].length * charWidth }
      const last = words.at(-1)
      // Una palabra puede venir partida en varios textos pegados: "$1,2" y "34.00".
      const isGlued = match.index === 0 && last && !/\s$/.test(previous?.text ?? '')
      if (isGlued && word.x - last.right < piece.size * 0.12) {
        last.text += word.text
        last.right = word.right
      } else words.push(word)
    }
    previous = piece
  }
  return words
}
