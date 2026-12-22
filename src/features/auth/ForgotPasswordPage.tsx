import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/fields'
import { authErrorMessage } from '../../lib/errors'
import { AuthLayout } from './AuthLayout'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/actualizar-contrasena`,
    })

    setLoading(false)

    if (resetError) {
      setError(authErrorMessage(resetError))
      return
    }

    setSubmitted(true)
  }

  if (submitted) {
    return (
      <AuthLayout title="Revisa tu correo" subtitle="Te enviamos un enlace para recuperar tu contraseña.">
        <p className="text-center text-sm text-muted">
          Si <span className="font-medium text-ink">{email}</span> tiene una cuenta, en unos minutos recibirás un correo
          con instrucciones.
        </p>
        <Link to="/login" className="mt-6 block text-center text-sm font-medium text-ink underline">
          Volver a iniciar sesión
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace a tu correo."
      footer={
        <Link to="/login" className="font-medium text-ink underline">
          Volver a iniciar sesión
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <TextField
          label="Correo"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {error && (
          <p role="alert" className="text-sm text-error-ink">
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading}>
          {loading ? 'Un momento…' : 'Enviar enlace'}
        </Button>
      </form>
    </AuthLayout>
  )
}
