import { useQueries } from '@tanstack/react-query'
import { getExchangeRate } from './exchangeRate'

const SIX_HOURS = 6 * 60 * 60_000
const storageKey = (from: string, to: string) => `contas:rate:${from}:${to}`

// Guarda el último tipo de cambio conocido para usarlo si el servicio no responde.
async function getRateWithFallback(from: string, to: string): Promise<number> {
  try {
    const rate = await getExchangeRate(from, to)
    localStorage.setItem(storageKey(from, to), String(rate))
    return rate
  } catch (error) {
    const saved = Number(localStorage.getItem(storageKey(from, to)))
    if (saved > 0) return saved
    throw error
  }
}

// `convert` lleva cualquier monto a la moneda `target`. Si no hay tipo de cambio,
// el monto cuenta como cero y la moneda aparece en `missing`: es preferible
// avisar que falta algo a sumar 100 dólares como si fueran 100 pesos.
export function useCurrencyRates(currencies: string[], target: string) {
  const foreign = Array.from(new Set(currencies)).filter((code) => code && code !== target)

  const results = useQueries({
    queries: foreign.map((from) => ({
      queryKey: ['exchange-rate', from, target],
      queryFn: () => getRateWithFallback(from, target),
      staleTime: SIX_HOURS,
    })),
  })

  const rates = new Map(foreign.map((from, index) => [from, results[index].data]))

  function convert(amount: number, from: string | null | undefined): number {
    if (!from || from === target) return amount
    return amount * (rates.get(from) ?? 0)
  }

  return {
    convert,
    loading: results.some((result) => result.isLoading),
    missing: foreign.filter((_, index) => results[index].isError),
  }
}
