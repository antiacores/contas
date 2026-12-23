import { useState } from 'react'
import { ChevronRight, Nfc } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { ConfirmSheet } from '../../components/ui/ConfirmSheet'
import { Card, ListCard, Page, RowButton, Section } from '../../components/ui/layout'
import { ErrorNote, ListSkeleton } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { formatDayHeading, formatShortDate, toISODate } from '../../lib/dates'
import { errorMessage } from '../../lib/errors'
import { refreshAll } from '../../lib/queryClient'
import { useAccounts } from '../accounts/useAccounts'
import { connectWallet, disconnectWallet } from './api/wallet'
import { CardSheet } from './components/CardSheet'
import { SettlePaymentSheet } from './components/SettlePaymentSheet'
import { SetupGuide } from './components/SetupGuide'
import { cardLabel, paymentAmount, type WalletCard, type WalletPayment } from './types'
import { useWallet } from './useWallet'

export function WalletPage() {
  const { access, cards, payments, loading, error } = useWallet()
  const { accounts } = useAccounts()
  const showToast = useToast()
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [payment, setPayment] = useState<WalletPayment | null>(null)
  const [card, setCard] = useState<WalletCard | null>(null)

  async function handleConnect() {
    setConnecting(true)
    try {
      await connectWallet()
      await refreshAll()
    } catch (err) {
      showToast(errorMessage(err, 'No se pudo conectar. Intenta de nuevo.'))
    }
    setConnecting(false)
  }

  return (
    <Page title="Pagos con Apple Pay" backTo="/configuracion">
      {loading && <ListSkeleton />}
      {error && <ErrorNote message={error} />}

      {payments.length > 0 && (
        <Section title="Por completar">
          <ListCard>
            {payments.map((item) => (
              <li key={item.id}>
                <RowButton
                  onClick={() => setPayment(item)}
                  title={item.merchant ?? 'Pago sin nombre'}
                  subtitle={`${formatShortDate(item.date)} · ${cardLabel(item.card)}`}
                  value={paymentAmount(item)}
                />
              </li>
            ))}
          </ListCard>
          <p className="px-1 text-[13px] text-muted">Tócalos para decir de qué cuenta son. Todavía no cuentan.</p>
        </Section>
      )}

      {!loading && !error && (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunken text-muted">
              <Nfc size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="text-[15px] font-medium">
              {!access
                ? 'Paga con tu iPhone y el gasto se anota solo'
                : access.last_received_at
                  ? `Conectado · último aviso: ${formatDayHeading(toISODate(new Date(access.last_received_at))).toLowerCase()}`
                  : 'Falta configurar tu iPhone'}
            </p>
          </div>
          <p className="text-sm text-soft">
            Funciona al acercar tu iPhone a la terminal. Lo que compres en línea o con la tarjeta física anótalo a mano.
            Si un pago sale rechazado puede anotarse igual: bórralo en Movimientos.
          </p>
          {!access && (
            <Button onClick={() => void handleConnect()} disabled={connecting}>
              {connecting ? 'Conectando…' : 'Conectar mi iPhone'}
            </Button>
          )}
        </Card>
      )}

      {cards.length > 0 && (
        <Section title="Tus tarjetas">
          <ListCard>
            {cards.map((item) => (
              <li key={item.name}>
                <RowButton
                  onClick={() => setCard(item)}
                  title={cardLabel(item.name)}
                  subtitle={`Se anota en ${accounts.find((account) => account.id === item.account_id)?.name ?? '…'}`}
                  value={<ChevronRight size={18} aria-hidden="true" className="text-muted" />}
                />
              </li>
            ))}
          </ListCard>
        </Section>
      )}

      {access && (
        <>
          <SetupGuide accessKey={access.key} />
          <Button variant="secondary" onClick={() => setDisconnecting(true)}>
            Desconectar
          </Button>
        </>
      )}

      {payment && <SettlePaymentSheet payment={payment} cards={cards} onClose={() => setPayment(null)} />}
      {card && <CardSheet card={card} onClose={() => setCard(null)} />}
      {disconnecting && (
        <ConfirmSheet
          title="Desconectar Apple Pay"
          message="Tu clave dejará de servir y los pagos ya no se anotarán solos. Lo que ya está anotado se queda. Para volver a conectarlo tendrás que poner una clave nueva en Atajos."
          confirmLabel="Desconectar"
          success="Apple Pay desconectado"
          onConfirm={disconnectWallet}
          onClose={() => setDisconnecting(false)}
        />
      )}
    </Page>
  )
}
