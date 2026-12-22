import { useCallback, useRef, useState, type ChangeEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Camera, X } from 'lucide-react'
import { Button, IconButton } from '../../../components/ui/Button'
import { Skeleton } from '../../../components/ui/states'
import { FormError } from '../../../lib/FormError'
import { shrinkImage } from '../../../lib/shrinkImage'
import { getReceiptUrl } from '../api/receipts'

// Una foto recién elegida, la ruta de una ya guardada, o nada.
export type Receipt = Blob | string | null

interface ReceiptFieldProps {
  receipt: Receipt
  onChange: (receipt: Receipt) => void
}

export function ReceiptField({ receipt, onChange }: ReceiptFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite volver a elegir la misma foto
    if (!file) return
    setReading(true)
    setError(null)
    try {
      onChange(await shrinkImage(file))
    } catch (err) {
      setError(err instanceof FormError ? err.message : 'No se pudo leer la foto. Prueba con otra.')
    } finally {
      setReading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-soft">Comprobante</span>
      {receipt ? (
        <div className="flex items-start gap-2">
          {typeof receipt === 'string' ? <SavedPhoto path={receipt} /> : <NewPhoto photo={receipt} />}
          <IconButton label="Quitar foto" onClick={() => onChange(null)}>
            <X size={18} />
          </IconButton>
        </div>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={reading}
          onClick={() => input.current?.click()}
        >
          <Camera size={18} aria-hidden="true" />
          {reading ? 'Preparando…' : 'Agregar foto'}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Foto del comprobante"
        onChange={(event) => void handleFile(event)}
        className="hidden"
      />
      {error && (
        <p role="alert" className="text-sm text-error-ink">
          {error}
        </p>
      )}
    </div>
  )
}

const PHOTO = 'h-40 max-w-full rounded-card border border-line object-cover'

function NewPhoto({ photo }: { photo: Blob }) {
  const show = useCallback(
    (image: HTMLImageElement) => {
      const url = URL.createObjectURL(photo)
      image.src = url
      return () => URL.revokeObjectURL(url)
    },
    [photo],
  )
  return <img ref={show} alt="Comprobante" className={PHOTO} />
}

// Al tocarla se abre completa, donde se puede acercar.
function SavedPhoto({ path }: { path: string }) {
  const { data: url, isError } = useQuery({
    queryKey: ['receipt', path],
    queryFn: () => getReceiptUrl(path),
    staleTime: 30 * 60_000, // el enlace dura una hora
  })
  const [broken, setBroken] = useState(false)

  if (isError || broken) return <p className="py-3 text-sm text-muted">No se pudo cargar la foto.</p>
  if (!url) return <Skeleton className="h-40 w-28" />
  return (
    <a href={url} target="_blank" rel="noreferrer" className="rounded-card">
      <img src={url} alt="Ver comprobante" onError={() => setBroken(true)} className={PHOTO} />
    </a>
  )
}
