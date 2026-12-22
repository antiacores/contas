import { useState } from 'react'
import { TextField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { authErrorMessage } from '../../../lib/errors'
import { FormError } from '../../../lib/FormError'
import { supabase } from '../../../lib/supabase'

export function EmailSheet({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')

  async function handleSubmit() {
    if (!email.trim()) throw new FormError('Escribe el correo nuevo.')
    const { error } = await supabase.auth.updateUser({ email: email.trim() })
    if (error) throw new FormError(authErrorMessage(error))
  }

  return (
    <FormSheet
      title="Cambiar correo"
      submitLabel="Enviar confirmación"
      success="Revisa tu correo para confirmar"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        label="Correo nuevo"
        type="email"
        autoComplete="email"
        hint="Te enviaremos un enlace al correo actual y al nuevo. El cambio se aplica al confirmarlo."
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
    </FormSheet>
  )
}

export function PasswordSheet({ onClose }: { onClose: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')

  async function handleSubmit() {
    if (password.length < 8) throw new FormError('La contraseña debe tener al menos 8 caracteres.')
    if (password !== confirmation) throw new FormError('Las contraseñas no coinciden.')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw new FormError(authErrorMessage(error))
  }

  return (
    <FormSheet
      title="Cambiar contraseña"
      submitLabel="Guardar contraseña"
      success="Contraseña actualizada"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        hint="Mínimo 8 caracteres."
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <TextField
        label="Repítela"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
    </FormSheet>
  )
}
