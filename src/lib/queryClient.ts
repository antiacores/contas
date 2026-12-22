import { QueryClient } from '@tanstack/react-query'

// Caché de datos compartida por todas las pantallas: al volver a una, se ve al
// instante lo último que se cargó mientras se actualiza por detrás.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 30 * 60_000,
      retry: 1,
    },
  },
})

// Un movimiento cambia saldos, presupuestos y gráficas a la vez, así que después
// de guardar algo se refresca todo. Solo se piden de nuevo los datos en pantalla.
export function refreshAll(): Promise<void> {
  return queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'exchange-rate' })
}
