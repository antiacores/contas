import { createContext, useContext } from 'react'
import type { Movement } from './types'

export type OpenMovementForm = (movement?: Movement) => void

export const MovementFormContext = createContext<OpenMovementForm>(() => {})

// Abre el registro de movimientos desde cualquier pantalla. Con un movimiento, lo edita.
export function useMovementForm(): OpenMovementForm {
  return useContext(MovementFormContext)
}
