import { useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/toast'
import { formatShortDate } from '../../../lib/dates'
import { formatCurrency } from '../../../lib/format'
import { refreshAll } from '../../../lib/queryClient'
import type { CardSchedule } from '../../payments/cards'
import { setCardPaidThrough } from '../api/accounts'

const listFormatter = new Intl.ListFormat('es-MX')

// Corte, fecha límite y aproximado del siguiente pago de una tarjeta.
export function NextCardPayment({ card, currency }: { card: CardSchedule; currency: string }) {
  const { next, mismatch, settled, canSettle } = card
  const showToast = useToast()
  const [busy, setBusy] = useState(false)

  async function settle(due: string | null) {
    setBusy(true)
    try {
      await setCardPaidThrough(card.id, due)
      await refreshAll()
      showToast(due ? 'Tarjeta marcada como pagada' : 'El pago vuelve a estar pendiente')
    } catch {
      showToast('No se pudo guardar. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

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
      {canSettle && (
        <>
          <Button size="sm" disabled={busy} onClick={() => void settle(next.due)}>
            <Check size={18} aria-hidden="true" />
            Ya pagué este mes
          </Button>
          <p className="text-[13px] text-muted">
            Aunque haya sido solo el mínimo: lo que falte se suma al siguiente pago. Registra el abono como traspaso si
            salió de tu cuenta, o como ingreso en la tarjeta si lo pagó otra persona.
          </p>
        </>
      )}
      {settled && (
        <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Check size={18} aria-hidden="true" className="shrink-0 text-success-ink" />
            Pago del {formatShortDate(settled)} listo
          </p>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void settle(null)}>
            Desmarcar
          </Button>
        </div>
      )}
    </section>
  )
}
