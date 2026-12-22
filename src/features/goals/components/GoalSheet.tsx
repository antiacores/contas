import { useState } from 'react'
import { AmountField, DateField, TextField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { FormError } from '../../../lib/FormError'
import { amountToInput, parseAmount } from '../../../lib/format'
import { createGoal, deleteGoal, updateGoal } from '../api/goals'
import type { Goal } from '../types'

const DEFAULT_COLOR = '#6F8E72'

interface GoalSheetProps {
  goal: Goal | null
  onClose: () => void
  onDeleted?: () => void
}

export function GoalSheet({ goal, onClose, onDeleted }: GoalSheetProps) {
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal ? amountToInput(goal.target_amount) : '')
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? '')

  async function handleSubmit() {
    if (!name.trim()) throw new FormError('Escribe para qué estás ahorrando.')
    const parsed = parseAmount(target)
    if (!parsed) throw new FormError('Escribe cuánto quieres juntar.')
    const input = {
      name: name.trim(),
      target_amount: parsed,
      target_date: targetDate || null,
      color: goal?.color ?? DEFAULT_COLOR,
    }
    if (goal) await updateGoal(goal.id, input)
    else await createGoal(input)
  }

  return (
    <FormSheet
      title={goal ? 'Editar ahorro' : 'Nuevo ahorro'}
      submitLabel={goal ? 'Guardar cambios' : 'Crear ahorro'}
      success={goal ? 'Ahorro actualizado' : 'Ahorro creado'}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        goal
          ? {
              question: `¿Eliminar "${goal.name}" y su historial? El dinero vuelve a contar en tus cuentas.`,
              success: 'Ahorro eliminado',
              action: () => deleteGoal(goal.id),
              onDeleted,
            }
          : undefined
      }
    >
      <TextField
        label="¿Para qué ahorras?"
        placeholder="Ej. Fondo de emergencia"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <AmountField label="¿Cuánto quieres juntar?" value={target} onChange={(event) => setTarget(event.target.value)} />
      <DateField label="Fecha límite (opcional)" value={targetDate} onChange={setTargetDate} />
    </FormSheet>
  )
}
