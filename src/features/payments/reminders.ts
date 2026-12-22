import { addDays } from '../../lib/dates'
import { formatCurrency } from '../../lib/format'
import type { ScheduledPayment } from './schedule'

export type ReminderDay = '0' | '1' | '3'

// El evento dura todo el día, así que el aviso se cuenta desde la medianoche.
// Los tres caen a las 9 de la mañana.
const TRIGGERS: Record<ReminderDay, string> = { '0': 'PT9H', '1': '-PT15H', '3': '-P2DT15H' }

const compact = (isoDate: string) => isoDate.replaceAll('-', '')

function repeatRule({ date, day, frequency, times }: ScheduledPayment): string {
  const end = times === null ? '' : `;COUNT=${times}`
  if (frequency === 'semanal') return `FREQ=WEEKLY${end}`
  if (frequency === 'quincenal') return `FREQ=WEEKLY;INTERVAL=2${end}`

  if (frequency === 'anual') {
    return day === 29 && date.slice(5, 7) === '02' ? `FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1${end}` : `FREQ=YEARLY${end}`
  }
  // Un calendario se salta los meses que no tienen día 31. Así se le pide el último
  // día que sí exista.
  if (day <= 28) return `FREQ=MONTHLY${end}`
  const days = [28, 29, 30, 31].filter((option) => option <= day).join(',')
  return `FREQ=MONTHLY;BYMONTHDAY=${days};BYSETPOS=-1${end}`
}

// Lo de una tarjeta cambia cada mes: una cifra fija en el calendario sería falsa.
function describe({ approximate, amountAt, currency }: ScheduledPayment): string {
  return approximate ? 'Revisa en Contas cuánto toca este mes.' : formatCurrency(amountAt(0), currency ?? 'MXN')
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
}

// El formato pide renglones de 75 bytes como máximo; lo que sobra sigue en el
// siguiente, que empieza con un espacio.
function foldLine(line: string): string {
  const encoder = new TextEncoder()
  let result = ''
  let size = 0
  for (const character of line) {
    const bytes = encoder.encode(character).length
    if (size + bytes > 75) {
      result += '\r\n '
      size = 1
    }
    result += character
    size += bytes
  }
  return result
}

// Archivo de calendario (.ics) con un evento que se repite por cada pago. El UID es
// fijo para que, al volver a agregarlo, el calendario pueda reconocer el evento.
export function buildReminders(payments: ScheduledPayment[], reminder: ReminderDay, now = new Date()): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Contas//Pagos//ES',
    'CALSCALE:GREGORIAN',
    ...payments.flatMap((payment) => {
      const title = escapeText(`Pagar ${payment.name}`)
      return [
        'BEGIN:VEVENT',
        `UID:${payment.id}@contas`,
        `DTSTAMP:${stamp}`,
        `SEQUENCE:${Math.floor(now.getTime() / 60_000)}`,
        `DTSTART;VALUE=DATE:${compact(payment.date)}`,
        `DTEND;VALUE=DATE:${compact(addDays(payment.date, 1))}`,
        `RRULE:${repeatRule(payment)}`,
        `SUMMARY:${title}`,
        `DESCRIPTION:${escapeText(describe(payment))}`,
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${title}`,
        `TRIGGER:${TRIGGERS[reminder]}`,
        'END:VALARM',
        'END:VEVENT',
      ]
    }),
    'END:VCALENDAR',
  ]
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}
