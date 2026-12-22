import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/errors'
import { listMovements } from './api/movements'
import type { Movement, MovementQuery } from './types'

const EMPTY: Movement[] = []

export function useMovements(query: MovementQuery = {}, enabled = true) {
  const { data, error, isPending, isPlaceholderData } = useQuery({
    queryKey: ['movements', query],
    queryFn: () => listMovements(query),
    placeholderData: keepPreviousData, // al cambiar de mes no parpadea la pantalla
    enabled,
  })

  return {
    movements: data ?? EMPTY,
    loading: enabled && isPending,
    refreshing: isPlaceholderData, // todavía muestra los datos de la consulta anterior
    error: error && !data ? errorMessage(error, 'No se pudieron cargar los movimientos.') : null,
  }
}
