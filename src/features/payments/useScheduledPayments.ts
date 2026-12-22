import { today } from '../../lib/dates'
import { useAccounts } from '../accounts/useAccounts'
import { useDebts } from '../debts/useDebts'
import { useMovements } from '../movements/useMovements'
import { useSubscriptions } from '../subscriptions/useSubscriptions'
import { cardDates, cardSchedule, hasCardDays, withCards } from './cards'
import { scheduledPayments } from './schedule'

// Todo lo que se paga cada cierto tiempo: suscripciones, deudas y tarjetas.
export function useScheduledPayments() {
  const now = today()
  const { accounts, ...accountsState } = useAccounts()
  const { subscriptions, ...subscriptionsState } = useSubscriptions()
  const { debts, ...debtsState } = useDebts()
  const withDays = accounts.filter(hasCardDays)
  const firstCutoff = withDays.map((card) => cardDates(card, now).cutoff).sort()[0]
  const { movements, ...movementsState } = useMovements({ dateFrom: firstCutoff }, withDays.length > 0)

  const states = [accountsState, subscriptionsState, debtsState, movementsState]
  const loading = states.some((state) => state.loading)
  const error = states.find((state) => state.error)?.error ?? null
  const cards = loading || error ? [] : withDays.map((card) => cardSchedule(card, debts, movements, now))

  return { payments: withCards(scheduledPayments(subscriptions, debts), cards, debts), cards, loading, error }
}
