import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listGoals } from './api/goals'
import type { Goal } from './types'

const EMPTY: Goal[] = []

export function useGoals() {
  const { data, error, isPending } = useQuery({ queryKey: ['goals'], queryFn: listGoals })

  return {
    goals: data ?? EMPTY,
    loading: isPending,
    error: error && !data ? errorMessage(error, 'No se pudieron cargar los ahorros.') : null,
  }
}
