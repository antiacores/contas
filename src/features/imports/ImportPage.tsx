import { useState } from 'react'
import { Check, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { Page } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { errorMessage } from '../../lib/errors'
import { refreshAll } from '../../lib/queryClient'
import { useAccounts } from '../accounts/useAccounts'
import { useCategories } from '../categories/useCategories'
import { deleteMovements } from '../movements/api/movements'
import { useMovements } from '../movements/useMovements'
import { PendingPayments } from '../wallet/components/PendingPayments'
import { FilePicker } from './components/FilePicker'
import { Review } from './components/Review'
import { count } from './count'
import type { ImportFile } from './readFile'

export function ImportPage() {
  const { accounts, loading: accountsLoading, error: accountsError } = useAccounts()
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories()
  // Todo el historial: hace falta para reconocer lo que ya está registrado.
  const { movements, loading: movementsLoading, error: movementsError } = useMovements()
  const [file, setFile] = useState<ImportFile | null>(null)
  const [savedIds, setSavedIds] = useState<string[] | null>(null)

  const error = accountsError ?? categoriesError ?? movementsError
  let content
  if (accountsLoading || categoriesLoading || movementsLoading) content = <ListSkeleton rows={4} />
  else if (error) content = <ErrorNote message={error} />
  else if (accounts.length === 0) {
    content = (
      <EmptyState
        icon={Upload}
        message="Primero crea la cuenta a la que pertenecen los movimientos."
        action={
          <Link to="/cuentas" className={buttonClass()}>
            Crear una cuenta
          </Link>
        }
      />
    )
  } else if (savedIds) {
    content = (
      <Done
        ids={savedIds}
        onReset={() => {
          setSavedIds(null)
          setFile(null)
        }}
      />
    )
  } else if (file) {
    content = (
      <Review
        file={file}
        accounts={accounts}
        categories={categories}
        existing={movements}
        onCancel={() => setFile(null)}
        onSaved={setSavedIds}
      />
    )
  } else content = <FilePicker accounts={accounts} onLoad={setFile} />

  return (
    <Page title="Importar" backTo="/exportar">
      {!savedIds && <PendingPayments hint="Complétalos antes, para no repetirlos" />}
      {content}
    </Page>
  )
}

function Done({ ids, onReset }: { ids: string[]; onReset: () => void }) {
  const showToast = useToast()
  const [busy, setBusy] = useState(false)

  async function handleUndo() {
    if (busy) return
    setBusy(true)
    try {
      await deleteMovements(ids)
      showToast('Importación deshecha')
      onReset()
    } catch (err) {
      showToast(errorMessage(err, 'No se pudo deshacer. Intenta de nuevo.'))
      setBusy(false)
    }
    void refreshAll()
  }

  return (
    <EmptyState
      icon={Check}
      message={ids.length === 1 ? 'Se importó 1 movimiento.' : `Se importaron ${count(ids.length)} movimientos.`}
      action={
        <div className="flex flex-col gap-2">
          <Link to="/movimientos" className={buttonClass()}>
            Ver movimientos
          </Link>
          <Button variant="ghost" onClick={() => void handleUndo()} disabled={busy}>
            {busy ? 'Deshaciendo…' : 'Deshacer importación'}
          </Button>
        </div>
      }
    />
  )
}
