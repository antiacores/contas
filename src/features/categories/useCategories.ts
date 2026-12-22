import { useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listCategories } from './api/categories'
import type { Category } from './types'

const EMPTY: Category[] = []

export function useCategories() {
  const { data, error, isPending } = useQuery({ queryKey: ['categories'], queryFn: listCategories })

  return {
    categories: data ?? EMPTY,
    loading: isPending,
    error: error && !data ? errorMessage(error, 'No se pudieron cargar las categorías.') : null,
  }
}
