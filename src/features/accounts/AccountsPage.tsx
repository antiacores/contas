import { useState } from 'react'
import { Plus, Wallet } from 'lucide-react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { ListCard, Page } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { useScheduledPayments } from '../payments/useScheduledPayments'
import { reorderAccounts } from './api/accounts'
import { AccountRow } from './components/AccountRow'
import { AccountSheet } from './components/AccountSheet'
import type { Account } from './types'
import { useAccounts } from './useAccounts'

export function AccountsPage() {
  const { accounts, loading, error } = useAccounts()
  const { cards } = useScheduledPayments()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [opened, setSheet] = useState<{ account: Account | null } | null>(null)
  // Desde Próximos pagos se llega con la tarjeta ya abierta.
  const [params, setParams] = useSearchParams()
  const linked = accounts.find((account) => account.id === params.get('tarjeta'))
  const sheet = opened ?? (linked ? { account: linked } : null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function closeSheet() {
    setSheet(null)
    if (params.has('tarjeta')) setParams({}, { replace: true })
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = accounts.findIndex((account) => account.id === active.id)
    const to = accounts.findIndex((account) => account.id === over.id)
    const reordered = arrayMove(accounts, from, to)

    // Optimista: la pantalla cambia al momento y se guarda por detrás.
    queryClient.setQueryData(['accounts'], reordered)
    try {
      await reorderAccounts(reordered.map((account) => account.id))
    } catch {
      showToast('No se pudo guardar el orden')
      await queryClient.invalidateQueries({ queryKey: ['accounts'] })
    }
  }

  const newButton = (
    <Button size="sm" onClick={() => setSheet({ account: null })}>
      <Plus size={18} aria-hidden="true" />
      Nueva cuenta
    </Button>
  )

  return (
    <Page title="Cuentas" action={accounts.length > 0 && newButton}>
      {loading && <ListSkeleton />}
      {error && <ErrorNote message={error} />}

      {!loading && !error && accounts.length === 0 && (
        <EmptyState
          icon={Wallet}
          message="Agrega tu primera cuenta: tu nómina, una tarjeta o el efectivo que traes."
          action={newButton}
        />
      )}

      {accounts.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={accounts.map((account) => account.id)} strategy={verticalListSortingStrategy}>
            <ListCard>
              {accounts.map((account) => (
                <AccountRow
                  key={account.id}
                  account={account}
                  card={cards.find((card) => card.id === account.id)}
                  onOpen={() => setSheet({ account })}
                />
              ))}
            </ListCard>
          </SortableContext>
        </DndContext>
      )}

      {sheet && (
        <AccountSheet
          account={sheet.account}
          card={cards.find((card) => card.id === sheet.account?.id)}
          onClose={closeSheet}
        />
      )}
    </Page>
  )
}
