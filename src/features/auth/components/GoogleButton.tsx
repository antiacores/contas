import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { Button } from '../../../components/ui/Button'
import { authErrorMessage } from '../../../lib/errors'
import { GoogleIcon } from './GoogleIcon'

export function GoogleButton() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setError(null)
    setLoading(true)

    // El navegador redirige a Google; al volver, Supabase ya deja la sesión
    // activa y el AuthProvider existente la detecta solo.
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })

    if (oauthError) {
      setError(authErrorMessage(oauthError))
      setLoading(false)
    }
    // No hace falta setLoading(false) en el caso exitoso: la página
    // navega fuera de la app hacia Google.
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" onClick={handleClick} disabled={loading}>
        <GoogleIcon />
        {loading ? 'Un momento…' : 'Continuar con Google'}
      </Button>
      {error && (
        <p role="alert" className="text-center text-sm text-error-ink">
          {error}
        </p>
      )}
    </div>
  )
}
