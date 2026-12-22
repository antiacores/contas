import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listSubscriptions } from './api/subscriptions'
import type { Subscription } from './types'

const EMPTY: Subscription[] = []

export function useSubscriptions() {
  const { data, error, isPending } = useQuery({ queryKey: ['subscriptions'], queryFn: listSubscriptions })

  return {
    subscriptions: data ?? EMPTY,
    loading: isPending,
    error: error && !data ? errorMessage(error, 'No se pudieron cargar las suscripciones.') : null,
  }
}
