import { useState } from 'react'
import { PiggyBank, Plus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { ListCard, Page } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton } from '../../components/ui/states'
import { GoalCard } from './components/GoalCard'
import { GoalSheet } from './components/GoalSheet'
import { useGoals } from './useGoals'

export function GoalsPage() {
  const { goals, loading, error } = useGoals()
  const [creating, setCreating] = useState(false)

  const newButton = (
    <Button size="sm" onClick={() => setCreating(true)}>
      <Plus size={18} aria-hidden="true" />
      Nuevo ahorro
    </Button>
  )

  return (
    <Page title="Ahorros" action={goals.length > 0 && newButton}>
      {loading && <ListSkeleton />}
      {error && <ErrorNote message={error} />}
      {!loading && !error && goals.length === 0 && (
        <EmptyState
          icon={PiggyBank}
          message="No tienes ahorros todavía. Empieza con un fondo de emergencia o ese viaje que quieres hacer."
          action={newButton}
        />
      )}
      {goals.length > 0 && (
        <ListCard>
          {goals.map((goal) => (
            <li key={goal.id}>
              <GoalCard goal={goal} />
            </li>
          ))}
        </ListCard>
      )}
      {creating && <GoalSheet goal={null} onClose={() => setCreating(false)} />}
    </Page>
  )
}
