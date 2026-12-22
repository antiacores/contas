import { useState, type FormEvent, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { FormError } from '../../lib/FormError'
import { errorMessage } from '../../lib/errors'
import { refreshAll } from '../../lib/queryClient'
import { Button } from './Button'
import { Sheet } from './Sheet'
import { useToast } from './toast'

interface DeleteAction {
  question: string
  success: string
  action: () => Promise<unknown>
  onDeleted?: () => void
}

interface FormSheetProps {
  title: string
  submitLabel: string
  success: string // aviso breve que aparece al guardar
  onClose: () => void
  onSubmit: () => Promise<unknown> // lanza FormError si falta o sobra algo
  remove?: DeleteAction
  children?: ReactNode
}

// Todos los formularios de la app comparten este comportamiento: validar, guardar,
// mostrar el error si lo hay, refrescar los datos, cerrar y confirmar con un aviso.
export function FormSheet({ title, submitLabel, success, onClose, onSubmit, remove, children }: FormSheetProps) {
  const showToast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false) // guardado: la hoja va de salida
  const [confirming, setConfirming] = useState(false)

  async function run(action: () => Promise<unknown>, message: string, fallback: string): Promise<boolean> {
    if (busy) return false
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof FormError ? err.message : errorMessage(err, fallback))
      setBusy(false)
      void refreshAll() // si el error fue por datos viejos en pantalla, se actualizan
      return false
    }
    void refreshAll()
    setDone(true)
    showToast(message)
    return true
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void run(onSubmit, success, 'No se pudo guardar. Intenta de nuevo.')
  }

  async function handleDelete() {
    if (!remove) return
    if (await run(remove.action, remove.success, 'No se pudo eliminar. Intenta de nuevo.')) remove.onDeleted?.()
  }

  return (
    <Sheet title={title} onClose={onClose} closing={done}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 pt-1">
        {children}

        {/* Fijo abajo: con el teclado abierto, "Guardar" sigue a la vista. */}
        <div className="sticky bottom-0 -mx-1 flex flex-col gap-3 rounded-t-card bg-canvas/75 px-1 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {error && (
            <p role="alert" className="text-sm text-error-ink">
              {error}
            </p>
          )}

          {confirming && remove ? (
            <div role="group" aria-label="Confirmar" className="flex flex-col gap-3 rounded-card bg-sunken p-4">
              <p className="text-sm text-soft">{remove.question}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" autoFocus onClick={() => setConfirming(false)} disabled={busy}>
                  Cancelar
                </Button>
                <Button variant="danger" size="sm" onClick={handleDelete} disabled={busy}>
                  {busy ? 'Eliminando…' : 'Eliminar'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              {remove && (
                <Button
                  variant="secondary"
                  aria-label="Eliminar"
                  title="Eliminar"
                  onClick={() => setConfirming(true)}
                  disabled={busy}
                >
                  <Trash2 size={18} />
                </Button>
              )}
              <Button type="submit" disabled={busy} className="flex-1">
                {done ? 'Listo' : busy ? 'Guardando…' : submitLabel}
              </Button>
            </div>
          )}
        </div>
      </form>
    </Sheet>
  )
}
