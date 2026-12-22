import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listAccounts } from './api/accounts'
import type { Account } from './types'

const EMPTY: Account[] = []

export function useAccounts() {
  const { data, error, isPending } = useQuery({ queryKey: ['accounts'], queryFn: listAccounts })

  return {
    accounts: data ?? EMPTY,
    loading: isPending,
    error: error && !data ? errorMessage(error, 'No se pudieron cargar las cuentas.') : null,
  }
}
