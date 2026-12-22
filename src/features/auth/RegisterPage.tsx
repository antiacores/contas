import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/fields'
import { authErrorMessage } from '../../lib/errors'
import { AuthLayout } from './AuthLayout'
import { GoogleButton } from './components/GoogleButton'
import { Divider } from './components/Divider'

export function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    const { error: signUpError } = await supabase.auth.signUp({ email, password })
    setLoading(false)

    if (signUpError) {
      setError(authErrorMessage(signUpError))
      return
    }

    setSubmitted(true)
  }

  if (submitted) {
    return (
      <AuthLayout title="Revisa tu correo" subtitle="Te enviamos un enlace para confirmar tu cuenta.">
        <p className="text-center text-sm text-muted">
          Abre el correo que enviamos a <span className="font-medium text-ink">{email}</span> y sigue el enlace para
          activar tu cuenta.
        </p>
        <Link to="/login" className="mt-6 block text-center text-sm font-medium text-ink underline">
          Volver a iniciar sesión
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Crea tu cuenta"
      subtitle="Empieza a ordenar tus finanzas."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-ink underline">
            Inicia sesión
          </Link>
        </>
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
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <TextField
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        {error && (
          <p role="alert" className="text-sm text-error-ink">
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading}>
          {loading ? 'Un momento…' : 'Crear cuenta'}
        </Button>
      </form>
      <div className="mt-6 flex flex-col gap-4">
        <Divider label="o" />
        <GoogleButton />
      </div>
    </AuthLayout>
  )
}
