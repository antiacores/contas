// Convierte errores técnicos (en inglés, de la base de datos o de la red) en
// frases sencillas. Si no reconoce el error, usa el mensaje de respaldo.
export function errorMessage(error: unknown, fallback: string): string {
  const { code, message = '' } = (error ?? {}) as { code?: string; message?: string }

  if (!navigator.onLine || /failed to fetch|load failed|networkerror/i.test(message)) {
    return 'No hay conexión. Revisa tu internet e intenta de nuevo.'
  }
  // Rechazos escritos por nuestras funciones de la base: ya vienen en palabras sencillas.
  if (code === 'PT409') return `${message}.`
  if (code === '23503') return 'No se puede eliminar porque hay información que depende de esto.'
  if (code === '23505') return 'Ya existe uno igual.'
  if (code === 'PGRST301' || /jwt/i.test(message)) return 'Tu sesión terminó. Vuelve a iniciar sesión.'
  return fallback
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_not_confirmed: 'Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.',
  user_already_exists: 'Ya existe una cuenta con ese correo.',
  email_exists: 'Ya existe una cuenta con ese correo.',
  weak_password: 'Elige una contraseña más segura.',
  same_password: 'La contraseña nueva debe ser distinta a la anterior.',
  email_address_invalid: 'Escribe un correo válido.',
  validation_failed: 'Revisa que el correo esté bien escrito.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
  over_email_send_rate_limit: 'Ya te enviamos un correo. Espera unos minutos antes de pedir otro.',
}

export function authErrorMessage(error: { code?: string; message?: string }): string {
  if (error.code && AUTH_MESSAGES[error.code]) return AUTH_MESSAGES[error.code]
  return errorMessage(error, 'Algo salió mal. Intenta de nuevo.')
}
