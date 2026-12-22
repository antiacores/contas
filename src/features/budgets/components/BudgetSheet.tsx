import { useState } from 'react'
import { AmountField, SelectField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { FormError } from '../../../lib/FormError'
import { amountToInput, parseAmount } from '../../../lib/format'
import type { Category } from '../../categories/types'
import { createBudget, deleteBudget, updateBudget } from '../api/budgets'
import type { Budget } from '../types'

interface BudgetSheetProps {
  budget: Budget | null
  categories: Category[] // categorías de gasto que aún no tienen presupuesto
  onClose: () => void
}

export function BudgetSheet({ budget, categories, onClose }: BudgetSheetProps) {
  const [categoryId, setCategoryId] = useState(budget?.category_id ?? categories[0]?.id ?? '')
  const [amount, setAmount] = useState(budget ? amountToInput(budget.amount) : '')

  async function handleSubmit() {
    if (!categoryId) throw new FormError('Elige una categoría.')
    const parsed = parseAmount(amount)
    if (!parsed) throw new FormError('Escribe un monto mayor a cero.')
    const input = { category_id: categoryId, amount: parsed }
    if (budget) await updateBudget(budget.id, input)
    else await createBudget(input)
  }

  return (
    <FormSheet
      title={budget ? (budget.category_name ?? 'Presupuesto') : 'Nuevo presupuesto'}
      submitLabel={budget ? 'Guardar cambios' : 'Crear presupuesto'}
      success={budget ? 'Presupuesto actualizado' : 'Presupuesto creado'}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        budget
          ? {
              question: `¿Eliminar el presupuesto de ${budget.category_name}? Tus movimientos no se borran.`,
              success: 'Presupuesto eliminado',
              action: () => deleteBudget(budget.id),
            }
          : undefined
      }
    >
      {!budget && (
        <SelectField label="Categoría" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
      )}
      <AmountField label="Cuánto al mes" value={amount} onChange={(event) => setAmount(event.target.value)} />
    </FormSheet>
  )
}
