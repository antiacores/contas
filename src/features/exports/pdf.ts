import { jsPDF } from 'jspdf'
import { formatNumericDate } from '../../lib/dates'
import { formatCurrency } from '../../lib/format'
import type { CashFlow } from '../movements/amounts'
import type { CategoryTotal } from '../statistics/breakdown'
import type { ExportRow } from './rows'

export interface Report {
  period: string // "Diciembre 2026"
  createdOn: string // "21 de diciembre de 2026"
  currency: string
  flow: CashFlow
  categories: CategoryTotal[]
  rows: ExportRow[]
  missingRates: string[]
}

// Medidas en puntos, hoja carta. Los colores son los del tema claro: el papel
// siempre es claro, aunque la app esté en modo oscuro.
const MARGIN = 48
const INK = '#2F2B28'
const MUTED = '#746B5E'
const LINE = '#ECE6DB'
const SAND = '#CBBBA5'

// Las fuentes incluidas en PDF cubren el español, pero no emojis ni otros alfabetos.
export function toPdfText(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function createPdf(report: Report): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'letter', compress: true })
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()
  const right = width - MARGIN
  const bottom = height - MARGIN - 16
  let y = MARGIN + 16

  function font(size: number, color = INK, style: 'normal' | 'bold' = 'normal') {
    doc.setFont('helvetica', style).setFontSize(size).setTextColor(color)
  }

  // Escribe en una línea; lo que no cabe se corta con puntos suspensivos.
  function write(value: string, x: number, maxWidth: number, align: 'left' | 'right' = 'left') {
    let text = toPdfText(value)
    if (doc.getTextWidth(text) > maxWidth) {
      while (text && doc.getTextWidth(`${text}...`) > maxWidth) text = text.slice(0, -1)
      text = `${text.trimEnd()}...`
    }
    doc.text(text, x, y, { align })
  }

  function rule() {
    doc.setDrawColor(LINE).setLineWidth(0.75).line(MARGIN, y, right, y)
  }

  function heading(title: string, needed: number) {
    y += 40
    if (y + needed > bottom) nextPage()
    font(13, INK, 'bold')
    write(title, MARGIN, right - MARGIN)
  }

  function nextPage() {
    doc.addPage()
    y = MARGIN + 16
  }

  font(10, MUTED)
  write('Contas', MARGIN, 200)
  write(`Creado el ${report.createdOn}`, right, 300, 'right')
  y += 34
  font(24, INK, 'bold')
  write(report.period, MARGIN, right - MARGIN)

  y += 36
  const totals: [string, number][] = [
    ['Ingresos', report.flow.income],
    ['Gastos', report.flow.expenses],
    ['Diferencia', report.flow.net],
  ]
  const column = (right - MARGIN) / totals.length
  totals.forEach(([label, amount], index) => {
    const x = MARGIN + column * index
    font(10, MUTED)
    write(label, x, column - 12)
    y += 20
    font(16, INK, 'bold')
    write(formatCurrency(amount, report.currency), x, column - 12)
    y -= 20
  })
  y += 20

  if (report.missingRates.length > 0) {
    y += 24
    font(10, MUTED)
    write(
      `Los totales no incluyen ${report.missingRates.join(' ni ')}: no se pudo consultar el tipo de cambio.`,
      MARGIN,
      right - MARGIN,
    )
  }

  if (report.categories.length > 0) {
    heading('En qué se fue', 60)
    y += 8
    const max = report.categories[0].total
    for (const category of report.categories) {
      y += 20
      if (y > bottom) nextPage()
      font(10)
      write(category.name, MARGIN, 150)
      const share = max > 0 ? category.total / max : 0
      doc.setFillColor(SAND).rect(MARGIN + 160, y - 7, Math.max(share * 200, 1), 7, 'F')
      font(10, MUTED)
      write(`${Math.round(category.share * 100)}%`, right - 100, 40, 'right')
      font(10)
      write(formatCurrency(category.total, report.currency), right, 95, 'right')
    }
  }

  function tableHeader() {
    y += 22
    font(9, MUTED)
    write('Fecha', MARGIN, 60)
    write('Descripción', MARGIN + 60, 180)
    write('Categoría', MARGIN + 240, 90)
    write('Cuenta', MARGIN + 335, 90)
    write('Monto', right, 90, 'right')
    y += 7
    rule()
  }

  heading('Movimientos', 70)
  tableHeader()
  for (const row of report.rows) {
    y += 18
    if (y > bottom) {
      nextPage()
      tableHeader()
      y += 18
    }
    font(9, MUTED)
    write(formatNumericDate(row.date), MARGIN, 55)
    font(9)
    write(row.description, MARGIN + 60, 172)
    font(9, MUTED)
    write(row.category || row.type, MARGIN + 240, 88)
    write(row.account, MARGIN + 335, 88)
    font(9)
    write(formatCurrency(row.amount, row.currency), right, 88, 'right')
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    y = height - MARGIN + 8
    font(9, MUTED)
    write(`${page} de ${pages}`, right, 100, 'right')
  }

  return doc.output('blob')
}
