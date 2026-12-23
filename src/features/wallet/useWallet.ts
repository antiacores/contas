import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { getWalletAccess, listWalletCards, listWalletPayments } from './api/wallet'
import type { WalletCard, WalletPayment } from './types'

const NO_CARDS: WalletCard[] = []
const NO_PAYMENTS: WalletPayment[] = []

// Pagos que llegaron del iPhone y falta completar.
export function useWalletPayments(): WalletPayment[] {
  const { data } = useQuery({ queryKey: ['wallet', 'payments'], queryFn: listWalletPayments })
  return data ?? NO_PAYMENTS
}

export function useWallet() {
  const access = useQuery({ queryKey: ['wallet', 'access'], queryFn: getWalletAccess })
  const cards = useQuery({ queryKey: ['wallet', 'cards'], queryFn: listWalletCards })
  const payments = useWalletPayments()

  return {
    access: access.data ?? null,
    cards: cards.data ?? NO_CARDS,
    payments,
    loading: access.isPending,
    error:
      access.error && access.data === undefined
        ? errorMessage(access.error, 'No se pudo cargar tu conexión con Apple Pay.')
        : null,
  }
}
