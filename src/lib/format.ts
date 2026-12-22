// Fuente única para formatear y leer dinero en toda la app.
const formatterCache = new Map<string, Intl.NumberFormat>()

function getFormatter(currencyCode: string, decimals: number): Intl.NumberFormat {
  const key = `${currencyCode}-${decimals}`
  let formatter = formatterCache.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
    formatterCache.set(key, formatter)
  }
  return formatter
}

export function formatCurrency(amount: number, currencyCode: string): string {
  // `|| 0` evita mostrar "-$0.00" cuando una resta deja un cero negativo.
  return getFormatter(currencyCode, 2).format(Math.round(amount * 100) / 100 || 0)
}

// Sin centavos: para totales y resúmenes, donde los centavos solo hacen ruido.
export function formatRounded(amount: number, currencyCode: string): string {
  return getFormatter(currencyCode, 0).format(Math.round(amount) || 0)
}

// Lee lo que la persona escribió ("1,234.50", "$ 80") y devuelve el número,
// o null si no es un monto válido.
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, '')
  if (!/^\d*\.?\d*$/.test(clean) || !/\d/.test(clean)) return null
  return Math.round(Number(clean) * 100) / 100
}

export function amountToInput(amount: number): string {
  return String(Math.abs(amount))
}
