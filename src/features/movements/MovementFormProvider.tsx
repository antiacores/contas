import { useCallback, useState, type ReactNode } from 'react'
import { MovementSheet } from './components/MovementSheet'
import { MovementFormContext } from './movementForm'
import type { Movement } from './types'

export function MovementFormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<{ movement: Movement | null } | null>(null)
  const open = useCallback((movement?: Movement) => setForm({ movement: movement ?? null }), [])

  return (
    <MovementFormContext.Provider value={open}>
      {children}
      {form && <MovementSheet movement={form.movement} onClose={() => setForm(null)} />}
    </MovementFormContext.Provider>
  )
}
