import { ChevronRight, Nfc } from 'lucide-react'
import { ListCard, RowLink } from '../../../components/ui/layout'
import { useWalletPayments } from '../useWallet'

// En Inicio: avisa que hay pagos con Apple Pay sin anotar, para que no se queden olvidados.
export function PendingPayments() {
  const count = useWalletPayments().length
  if (count === 0) return null
  return (
    <ListCard>
      <li>
        <RowLink
          to="/configuracion/apple-pay"
          leading={<Nfc size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />}
          title={count === 1 ? '1 pago por completar' : `${count} pagos por completar`}
          subtitle="Llegaron con Apple Pay y aún no cuentan"
          value={<ChevronRight size={18} aria-hidden="true" className="text-muted" />}
        />
      </li>
    </ListCard>
  )
}
