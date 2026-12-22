import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listContributions } from './api/contributions'
import type { GoalContribution } from './types'

const EMPTY: GoalContribution[] = []

export function useGoalContributions(goalId: string) {
  const { data, error, isPending } = useQuery({
    queryKey: ['goal-contributions', goalId],
    queryFn: () => listContributions(goalId),
  })

  return {
    contributions: data ?? EMPTY,
    loading: isPending,
    error: error && !data ? errorMessage(error, 'No se pudo cargar el historial.') : null,
  }
}
