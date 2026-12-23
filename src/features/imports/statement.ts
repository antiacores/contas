import { addDays, today } from '../../lib/dates'
import { normalizeText } from '../../lib/text'
import type { Table } from './columns'
import { buildDate, MONTHS, parseDate, parseSignedAmount } from './values'

export interface Word {
  text: string
  x: number
  right: number
}

export type Line = Word[]

export interface Statement {
  table: Table
  installments: number // compras a meses que trae el archivo y no se importan
  // false: lo leído no suma lo mismo que los totales del banco; null: el archivo no los trae
  matchesTotals: boolean | null
}

const HEADER = ['Fecha', 'Descripción', 'Monto', 'Cargos', 'Abonos']

const textOf = (words: Word[]) => words.map((word) => word.text).join(' ')

// --- Fechas ---

const MONTH =
  '(ene(?:ro)?|jan|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|apr|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|aug|sept?(?:iembre)?|set|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?|dec)\\.?'
const DAY_FIRST = new RegExp(
  `^(\\d{1,2})(?:[/\\-. ]| de )?${MONTH}(?:[/\\-](\\d{4}|\\d{2})| (?:del? )?(\\d{4}))?(?=[ ,:]|$)`,
)
const MONTH_FIRST = new RegExp(`^${MONTH}[ /\\-](\\d{1,2})(?:,? (\\d{4}))?(?= |$)`)
const NUMERIC = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?(?= |$)/
const ISO = /^(\d{4})-(\d{2})-(\d{2})(?= |$)/

interface LeadingDate {
  date: string
  hasYear: boolean
  words: number // cuántas palabras ocupa
}

// Muchos estados de cuenta escriben "12 DIC", sin año. Se toma el más reciente que
// no pase del corte: así, en un corte de enero, diciembre es del año anterior.
function completeDate(month: number, day: number, year: string | undefined, limit: string): string | null {
  if (year) return buildDate(Number(year), month, day)
  const limitYear = Number(limit.slice(0, 4))
  for (const candidate of [limitYear, limitYear - 1]) {
    const date = buildDate(candidate, month, day)
    if (date && date <= limit) return date
  }
  return null
}

function leadingDate(words: Word[], limit: string): LeadingDate | null {
  const text = normalizeText(textOf(words.slice(0, 6)))
  let match: RegExpExecArray | null
  let parts: [month: number, day: number, year: string | undefined]
  if ((match = ISO.exec(text))) parts = [Number(match[2]), Number(match[3]), match[1]]
  else if ((match = DAY_FIRST.exec(text))) {
    parts = [MONTHS[match[2].slice(0, 3)], Number(match[1]), match[3] ?? match[4]]
  } else if ((match = MONTH_FIRST.exec(text))) parts = [MONTHS[match[1].slice(0, 3)], Number(match[2]), match[3]]
  else if ((match = NUMERIC.exec(text))) parts = [Number(match[2]), Number(match[1]), match[3]]
  else return null
  const date = completeDate(...parts, limit)
  return date ? { date, hasYear: parts[2] !== undefined, words: match[0].split(' ').length } : null
}

const FULL_DATE = /\d{1,2}(?:[/\-. ]| de )(?:\d{1,2}|[a-z]{3,10})\.?(?:[/\-. ]| del? )\d{4}(?!\d)/g

// El último día que cubre el archivo.
function findLimit(lines: Line[]): string {
  const now = today()
  let cutoff: string | null = null
  let latest: string | null = null
  for (const line of lines) {
    const text = normalizeText(textOf(line))
    for (const match of text.matchAll(FULL_DATE)) {
      const date = parseDate(match[0], 'dia')
      if (!date || date > now) continue
      const before = text.slice(0, match.index)
      if (!cutoff && (/corte\W*$/.test(before) || /(periodo|del) .*\b(al|a|-)\W*$/.test(before))) cutoff = date
      if (!latest || date > latest) latest = date
    }
  }
  return cutoff ?? latest ?? now
}

// --- Montos ---

interface Amount {
  value: number // con signo
  sign: '+' | '-' | ''
  x: number
  right: number
  start: number // palabras que ocupa, para separarlo de la descripción
  end: number
}

const AMOUNT = /^\(?[+\-\u2212]?\$?[+\-\u2212]?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}\)?(?:[-\u2212]|CR)?$/i
const AMOUNT_PREFIX = /^(?:[+\-\u2212]?\$?|MXN|MN|M\.N\.)$/i
const FOREIGN = /^(?:USD|EUR|GBP|CAD|JPY|BRL|COP|CLP|ARS|TC|T\.C\.|TC:|x)$/i

function readAmounts(words: Word[]): Amount[] {
  const amounts: Amount[] = []
  words.forEach((word, index) => {
    if (!AMOUNT.test(word.text)) return
    let start = index
    while (start > 0 && AMOUNT_PREFIX.test(words[start - 1].text)) start--
    // "USD 12.50 TC 18.40" explica una compra en otra moneda; no es lo que se cobró.
    if (FOREIGN.test(words[start - 1]?.text ?? '') || /^(USD|EUR)$/i.test(words[index + 1]?.text ?? '')) return
    const text = textOf(words.slice(start, index + 1))
    const isNegative = /[-\u2212(]|CR$/i.test(text)
    const value = Math.abs(parseSignedAmount(text) ?? 0)
    amounts.push({
      value: isNegative ? -value : value,
      sign: isNegative ? '-' : text.includes('+') ? '+' : '',
      x: words[start].x,
      right: word.right,
      start,
      end: index + 1,
    })
  })
  return amounts
}

// Los montos con los que termina el renglón; los de en medio son parte de la descripción.
function trailingAmounts(words: Word[]): Amount[] {
  const amounts = readAmounts(words)
  let end = words.length
  while (end > 0 && /^(?:MXN|MN|M\.N\.)$/i.test(words[end - 1].text)) end--
  const trailing: Amount[] = []
  for (const amount of amounts.toReversed()) {
    if (amount.end !== end) break
    trailing.unshift(amount)
    end = amount.start
  }
  return trailing
}

// --- Encabezados de la tabla ---

type Role = 'charge' | 'deposit' | 'amount' | 'balance'

interface HeaderColumn {
  role: Role
  x: number
  right: number
}

const ROLES: Record<string, Role> = {
  cargo: 'charge',
  cargos: 'charge',
  retiro: 'charge',
  retiros: 'charge',
  abono: 'deposit',
  abonos: 'deposit',
  deposito: 'deposit',
  depositos: 'deposit',
  monto: 'amount',
  importe: 'amount',
  saldo: 'balance',
  saldos: 'balance',
  operacion: 'balance',
  liquidacion: 'balance',
}
const OTHER_HEADERS = /\b(fecha|descripcion|concepto|detalle|movimiento|movimientos|referencia|comercio|oper)\b/

function readHeader(line: Line): HeaderColumn[] | null {
  if (line.length > 20) return null
  const names = line.map((word) => normalizeText(word.text).replace(/[:.*]/g, ''))
  const columns = names.flatMap((name, index) =>
    ROLES[name] ? [{ role: ROLES[name], index, x: line[index].x, right: line[index].right }] : [],
  )
  const charge = columns.find((column) => column.role === 'charge')
  const deposit = columns.find((column) => column.role === 'deposit')
  if (charge && deposit) {
    // "Cargos y abonos" es un título, no dos columnas.
    const isTitle = names
      .slice(Math.min(charge.index, deposit.index), Math.max(charge.index, deposit.index))
      .includes('y')
    // "Operación" y "Liquidación" son saldos solo a la derecha; antes, son fechas.
    const lastX = Math.max(charge.x, deposit.x)
    if (!isTitle) {
      return columns.filter(
        ({ role, x }) => role === 'charge' || role === 'deposit' || (role === 'balance' && x > lastX),
      )
    }
  }
  const amount = columns.findLast((column) => column.role === 'amount')
  if (!amount || !OTHER_HEADERS.test(names.join(' '))) return null
  return columns.filter(({ role, x }) => role === 'amount' || (role === 'balance' && x > amount.x))
}

function columnOf(amount: Amount, columns: HeaderColumn[]): Role {
  const distance = (column: HeaderColumn) =>
    Math.min(
      Math.abs(column.right - amount.right),
      Math.abs(column.x - amount.x),
      Math.abs(column.x + column.right - amount.x - amount.right) / 2,
    )
  return columns.reduce((best, column) => (distance(column) < distance(best) ? column : best)).role
}

// --- Renglones ---

const NOT_A_MOVEMENT =
  /^((saldo|total|subtotal|limite|pago minimo|pago para no|fecha|periodo|corte|hasta)\b|al? \d|- \d|del? \d)/
const INSTALLMENTS_TITLE = /^(compras|cargos|movimientos|saldos?|planes|mensualidades)\b.*\bmeses\b/
const REGULAR_TITLE = /no a meses|^(cargos|compras|movimientos|detalle|desglose)\b.*\b(regulares|movimientos|abonos)\b/
// Banamex pone el monto de un pago recibido hasta seis renglones abajo de su fecha.
const MAX_DETAIL_LINES = 8
const CLOSING_LINE = /^(saldo|total|subtotal)\b/

// En los traspasos, el concepto viene abajo: "BNET 1234567890 flores Referencia…" en
// BBVA, "CONCEPTO: flores" en Banamex. Dice más que "PAGO CUENTA DE TERCERO".
const CONCEPT = /^(?:BNET \d+ ?|\d{7})(\D.*?) Referencia\b|^CONCEPTO: *(\S.*)$/i

// La mensualidad de una compra que ya está en el saldo: "04 DE 06 MUEBLERIA" en BBVA,
// "HOTEL 002 de 003" en Banamex.
const MONTHLY_SHARE = /^\d{1,3} de \d{1,3} | \d{1,3} de \d{1,3}$/

// En las tarjetas, los intereses del periodo solo vienen en el resumen.
const SUMMARY_CHARGES: [RegExp, string][] = [
  [/\bmonto de intereses$/, 'Intereses'],
  [/\biva de intereses y comisiones$/, 'IVA de intereses y comisiones'],
  [/\bmonto de comisiones$/, 'Comisiones'],
]

interface Row {
  date: string
  description: string
  amount: Amount | null
  column: Role
  detailLines: number
  hasConcept?: boolean
}

function cleanDescription(words: Word[]): string {
  return textOf(words)
    .replace(/\s*;?\s*tarjeta digital\b.*$/i, '')
    .replace(/^(DLO|STR|MERPAGO|MERCADOPAGO|PAYU|CLIP|SQ|SUMUP|CONEKTA|OPENPAY|ZETTLE) ?\* ?/i, '') // quien procesó el cobro
    .replace(/^\d{1,2}:\d{2}(:\d{2})?( ?(am|pm|hrs?))?\b\.?/i, '') // la hora
    .replace(/^(SPEI (?:RECIBIDO|ENVIADO))(?=\S)/, '$1 ')
    .replace(/^[A-Z]\d{2} (?=\S)/, '') // clave interna de BBVA: "T17 SPEI ENVIADO"
    .replace(/ [A-ZÑ&]{3,4} ?\d{6}[A-Z0-9]{3} ?(MX)?$/, '') // RFC del comercio
    .replace(/\s+/g, ' ')
    .trim()
}

// Convierte el texto de un estado de cuenta en la misma tabla que sale de un CSV,
// para que todo lo demás funcione igual. No hay una regla por banco: se apoya en
// lo que comparten, un renglón que empieza con fecha y termina con monto.
export function readStatement(lines: Line[]): Statement {
  const limit = findLimit(lines)
  // Unos días de margen: algunos cargos se aplican justo después del corte.
  const lastDay = [addDays(limit, 5), today()].sort()[0]
  const rows: Row[] = []
  let columns: HeaderColumn[] | null = null
  let inInstallments = false
  let installments = 0
  const monthlyShares: Row[] = []
  const totals: { charges?: number; credits?: number; net?: number } = {}
  const summary: Row[] = []
  let open: Row | null = null // último renglón, por si su monto o descripción siguen abajo

  function takeAmount(row: Row, amounts: Amount[]) {
    const byRole = columns && amounts.map((amount) => ({ amount, role: columnOf(amount, columns!) }))
    const found = byRole?.find(({ role }) => role !== 'balance')
    row.amount = found?.amount ?? amounts[0]
    row.column = found?.role ?? 'amount'
  }

  for (const line of lines) {
    const first = leadingDate(line, lastDay)
    const amounts = trailingAmounts(line)

    if (!first) {
      const text = normalizeText(textOf(line))
      for (const found of readAmounts(line)) {
        const before = normalizeText(textOf(line.slice(0, found.start)))
        const cents = Math.round(Math.abs(found.value) * 100)
        // Un estado de cuenta con varias tarjetas trae un total por cada una.
        if (/\btotal (de |importe )?cargos$|^retiros y cargos$/.test(before))
          totals.charges = (totals.charges ?? 0) + cents
        if (/\btotal (de |importe )?abonos$|^depositos y abonos$/.test(before))
          totals.credits = (totals.credits ?? 0) + cents
        // Klar da uno solo: cargos menos pagos.
        if (/^total de transacciones\b/.test(before)) totals.net = Math.round(found.value * 100)
        const charge = SUMMARY_CHARGES.find(([name]) => name.test(before))
        if (charge && found.sign === '+' && !summary.some((row) => row.description === charge[1])) {
          summary.push({ date: limit, description: charge[1], amount: found, column: 'amount', detailLines: 0 })
        }
      }
      const header = readHeader(line)
      if (header) {
        columns = header
        open = null
        continue
      }
      if (amounts.length === 0 && (REGULAR_TITLE.test(text) || INSTALLMENTS_TITLE.test(text))) {
        inInstallments = !REGULAR_TITLE.test(text)
        columns = null
        open = null
        continue
      }
      if (!open) continue
      const needsAmount = !open.amount
      if (
        (needsAmount && open.description !== '' ? CLOSING_LINE : NOT_A_MOVEMENT).test(text) ||
        ++open.detailLines > MAX_DETAIL_LINES
      ) {
        open = null
        continue
      }
      const conceptMatch = CONCEPT.exec(textOf(line))
      const concept = (conceptMatch?.[1] ?? conceptMatch?.[2])?.trim()
      if (concept && !open.hasConcept) {
        open.hasConcept = true
        if (!normalizeText(concept).startsWith('transferencia')) {
          open.description = `${concept.charAt(0).toUpperCase()}${concept.slice(1)} · ${open.description}`
        }
        continue
      }
      if (needsAmount && amounts.length > 0) takeAmount(open, amounts)
      if (open.description === '') {
        open.description = cleanDescription(amounts.length > 0 ? line.slice(0, amounts[0].start) : line)
      }
      continue
    }

    open = null
    if (first.date > lastDay) continue // la fecha límite de pago, por ejemplo
    let rest = line.slice(first.words)
    // Fecha de compra y fecha de cargo, en el orden que quiera el banco: la compra
    // siempre es la primera de las dos.
    const second = leadingDate(rest, lastDay)
    if (second) rest = rest.slice(second.words)
    const date = second && second.date < first.date ? second.date : first.date
    const restAmounts = trailingAmounts(rest)
    const words = restAmounts.length > 0 ? rest.slice(0, restAmounts[0].start) : rest
    const description = cleanDescription(words)
    if (NOT_A_MOVEMENT.test(normalizeText(description))) continue

    // Monto original, saldo y mensualidad: es el resumen de una compra a meses.
    const isInstallment = readAmounts(rest).length >= 2 && /\b\d{1,2} (de|\/) \d{1,2}\b/.test(textOf(rest))
    if (inInstallments || isInstallment) {
      if (readAmounts(rest).length > 0) installments++
      continue
    }
    const row: Row = { date, description, amount: null, column: 'amount', detailLines: 0 }
    if (restAmounts.length > 0) takeAmount(row, restAmounts)
    if (MONTHLY_SHARE.test(normalizeText(description))) {
      monthlyShares.push(row)
      continue
    }
    rows.push(row)
    open = row
  }

  const complete = rows.filter((row) => row.amount !== null && row.amount.value !== 0)
  // En centavos: sumar pesos con decimales acumula errores.
  const read = { charges: 0, credits: 0 }
  for (const { amount, column } of [...complete, ...monthlyShares]) {
    const isCredit = column === 'deposit' || (column === 'amount' && amount?.sign === '-')
    read[isCredit ? 'credits' : 'charges'] += Math.round(Math.abs(amount?.value ?? 0) * 100)
  }
  const hasInterest = complete.some((row) =>
    /\b(interes|intereses|comision|iva)\b/.test(normalizeText(row.description)),
  )
  if (!hasInterest) complete.push(...summary.filter((row) => row.amount!.value > 0))
  let matchesTotals: boolean | null = null
  if (totals.charges !== undefined && totals.credits !== undefined) {
    matchesTotals = totals.charges === read.charges && totals.credits === read.credits
  } else if (totals.net !== undefined) matchesTotals = Math.abs(totals.net) === Math.abs(read.charges - read.credits)
  return {
    table: toTable(mergePayments(complete)),
    // La misma compra sale en el resumen a meses y como mensualidad.
    installments: Math.max(installments, monthlyShares.length),
    matchesTotals,
  }
}

// Klar reparte un mismo pago entre todo lo que se le debe y escribe un renglón por
// cada parte. Se junta, porque la persona hizo un solo pago.
function mergePayments(rows: Row[]): Row[] {
  const merged: Row[] = []
  for (const row of rows) {
    const isPayment = row.amount!.sign === '-' && /^pago de linea de credito$/.test(normalizeText(row.description))
    const same = merged.find((other) => isPayment && other.description === row.description && other.date === row.date)
    if (same) same.amount = { ...same.amount!, value: same.amount!.value + row.amount!.value }
    else merged.push({ ...row })
  }
  return merged
}

function toTable(rows: Row[]): Table {
  const hasColumns = rows.some((row) => row.column === 'charge' || row.column === 'deposit')
  const signs = new Set(rows.map((row) => row.amount!.sign))
  // Si solo los depósitos llevan "+", lo que no tiene signo es lo que salió.
  const plusIsDeposit = !hasColumns && signs.has('+') && signs.has('') && !signs.has('-')

  const cells = rows.map(({ date, description, amount, column }) => {
    const { value, sign } = amount!
    const money = plusIsDeposit && sign === '' ? -value : value
    return [
      date,
      description,
      column === 'amount' || column === 'balance' ? money.toFixed(2) : '',
      column === 'charge' ? Math.abs(value).toFixed(2) : '',
      column === 'deposit' ? Math.abs(value).toFixed(2) : '',
    ]
  })
  return {
    header: HEADER,
    rows: cells,
    columns: hasColumns ? { date: 0, description: 1, charge: 3, deposit: 4 } : { date: 0, description: 1, amount: 2 },
    isStatement: true,
    positiveIs: plusIsDeposit ? 'ingreso' : undefined,
  }
}

// --- ¿De qué cuenta es? ---

export const BANK_NAMES: Record<string, RegExp> = {
  bbva: /\bbbva\b/,
  santander: /\bsantander\b/,
  banorte: /\bbanorte\b/,
  citibanamex: /\b(citi)?banamex\b/,
  hsbc: /\bhsbc\b/,
  scotiabank: /\bscotiabank\b/,
  inbursa: /\binbursa\b/,
  azteca: /\bbanco azteca\b/,
  nu: /\bnu mexico\b|\bnu\.com\.mx\b|\bnubank\b/,
  klar: /\bklar\b/,
  falabella: /\bfalabella\b/,
}

export interface StatementOwner {
  bank: string | null
  isCredit: boolean
}

export function findOwner(lines: Line[]): StatementOwner {
  // Sin los renglones con monto: ahí aparecen otros bancos, por los traspasos.
  const text = lines
    .filter((line) => readAmounts(line).length === 0)
    .map((line) => normalizeText(textOf(line)))
    .join('\n')
  const mentions = Object.entries(BANK_NAMES)
    .map(([bank, name]) => ({ bank, count: text.match(new RegExp(name, 'g'))?.length ?? 0 }))
    .sort((a, b) => b.count - a.count)
  const all = lines.map((line) => normalizeText(textOf(line))).join('\n')
  return {
    bank: mentions[0].count > 0 ? mentions[0].bank : null,
    isCredit: /pago minimo|pago para no generar intereses|limite de credito/.test(all),
  }
}
