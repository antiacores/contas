import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listDebts } from './api/debts'
import type { Debt } from './types'

const EMPTY: Debt[] = []

export function useDebts() {
  const { data, error, isPending } = useQuery({ queryKey: ['debts'], queryFn: listDebts })

  return {
    debts: data ?? EMPTY,
    loading: isPending,
    error: error && !data ? errorMessage(error, 'No se pudieron cargar las deudas.') : null,
  }
}
