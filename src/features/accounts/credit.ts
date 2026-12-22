import { formatCurrency } from '../../lib/format'

// Con intereses y comisiones, el banco puede dejarte debiendo más que tu límite. Es un
// caso normal: se avisa, pero nunca impide guardar.
export function creditStatus(available: number, currency: string): string {
  return available < 0
    ? `Pasas tu límite por ${formatCurrency(-available, currency)}`
    : `Disponible ${formatCurrency(available, currency)}`
}
