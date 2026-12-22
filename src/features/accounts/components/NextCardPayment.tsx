import { formatShortDate } from '../../../lib/dates'
import { formatCurrency } from '../../../lib/format'
import type { CardSchedule } from '../../payments/cards'

const listFormatter = new Intl.ListFormat('es-MX')

// Corte, fecha límite y aproximado del siguiente pago de una tarjeta.
export function NextCardPayment({ card: { next, mismatch }, currency }: { card: CardSchedule; currency: string }) {
  return (
    <section aria-label="Próximo pago" className="flex flex-col gap-3 rounded-input bg-sunken p-4">
      {!mismatch && (
        <div>
          <p className="text-[13px] text-muted">Te tocará pagar, aproximado</p>
          <p className="tabular text-2xl font-semibold tracking-tight">{formatCurrency(next.amount, currency)}</p>
        </div>
      )}
      <dl className="flex gap-8 text-sm">
        <div>
          <dt className="text-[13px] text-muted">Corte</dt>
          <dd className="font-medium">{formatShortDate(next.cutoff)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted">Pago</dt>
          <dd className="font-medium">{formatShortDate(next.due)}</dd>
        </div>
      </dl>
      <p className="text-[13px] text-muted">
        {mismatch
          ? 'Esta tarjeta debe menos que lo que falta de sus compras a meses. Suma esas compras a lo que debes, o marca en Deudas los pagos que ya hiciste, para calcular cuánto te toca.'
          : `Para no generar intereses, con lo registrado hasta hoy.${
              next.debts.length > 0 ? ` Incluye la mensualidad de ${listFormatter.format(next.debts)}.` : ''
            } No suma intereses ni comisiones del banco.`}
      </p>
    </section>
  )
}
