import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Lock, Upload } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/fields'
import { EmptyState, ErrorNote } from '../../../components/ui/states'
import type { Account } from '../../accounts/types'
import { FileError, PasswordNeeded, readFile, type ImportFile } from '../readFile'

interface FilePickerProps {
  accounts: Account[]
  onLoad: (file: ImportFile) => void
}

export function FilePicker({ accounts, onLoad }: FilePickerProps) {
  const input = useRef<HTMLInputElement>(null)
  const [locked, setLocked] = useState<ArrayBuffer | null>(null) // PDF que espera su contraseña
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load(bytes: ArrayBuffer, withPassword?: string) {
    setBusy(true)
    setError(null)
    try {
      onLoad(await readFile(bytes, accounts, withPassword))
    } catch (err) {
      if (err instanceof PasswordNeeded) {
        setLocked(bytes)
        if (err.wasWrong) setError('Esa contraseña no abre el archivo.')
      } else if (err instanceof FileError) setError(err.message)
      else if (!navigator.onLine) setError('Necesitas internet la primera vez que abres un PDF.')
      else setError('No se pudo leer el archivo. Revisa que sea un PDF o un CSV.')
    } finally {
      setBusy(false)
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite volver a elegir el mismo archivo
    if (!file) return
    setLocked(null)
    setPassword('')
    await load(await file.arrayBuffer())
  }

  function handlePassword(event: FormEvent) {
    event.preventDefault()
    if (locked && password) void load(locked, password)
  }

  return (
    <>
      {locked ? (
        <form onSubmit={handlePassword} className="mx-auto flex w-full max-w-sm flex-col gap-4 py-10">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-sunken text-muted">
            <Lock size={24} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <TextField
            label="Contraseña del PDF"
            type="password"
            autoComplete="off"
            autoFocus
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hint="Es la que te dio tu banco. Se usa solo en este dispositivo y no se guarda."
          />
          <Button type="submit" disabled={busy || password === ''}>
            {busy ? 'Abriendo…' : 'Abrir'}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => input.current?.click()}>
            Elegir otro archivo
          </Button>
        </form>
      ) : (
        <EmptyState
          icon={Upload}
          message="Elige el estado de cuenta de tu banco en PDF o CSV, o un respaldo de Contas. Se lee en tu dispositivo y podrás revisarlo antes de guardar."
          action={
            <Button onClick={() => input.current?.click()} disabled={busy}>
              {busy ? 'Leyendo…' : 'Elegir archivo'}
            </Button>
          }
        />
      )}
      {/* Varios tipos: cada sistema llama distinto a un CSV y no deja elegir lo que no reconoce. */}
      <input
        ref={input}
        type="file"
        accept=".pdf,.csv,.txt,.tsv,application/pdf,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel"
        aria-label="Archivo del banco"
        onChange={(event) => void handleFile(event)}
        className="hidden"
      />
      {error && <ErrorNote message={error} />}
    </>
  )
}
