import { useState } from 'react'
import { Pencil, PiggyBank, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CountUp } from '../../components/ui/CountUp'
import { Button, IconButton } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonClass'
import { ConfirmSheet } from '../../components/ui/ConfirmSheet'
import { Card, ListCard, Page, Progress, RowContent, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton } from '../../components/ui/states'
import { daysUntil, formatLongDate, formatShortDate } from '../../lib/dates'
import { formatCurrency, formatRounded } from '../../lib/format'
import { useSettings } from '../../lib/settings/useSettings'
import { useAccounts } from '../accounts/useAccounts'
import { deleteContribution } from './api/contributions'
import { ContributionSheet } from './components/ContributionSheet'
import { GoalSheet } from './components/GoalSheet'
import type { Goal, GoalContribution } from './types'
import { useGoalContributions } from './useGoalContributions'
import { useGoals } from './useGoals'

export function GoalDetailPage() {
  const { goalId = '' } = useParams<{ goalId: string }>()
  const { goals, loading, error } = useGoals()
  const goal = goals.find((item) => item.id === goalId)

  if (goal) return <GoalDetail goal={goal} />
  return (
    <Page title="Ahorro" backTo="/ahorros">
      {loading && <ListSkeleton />}
      {error && <ErrorNote message={error} />}
      {!loading && !error && (
        <EmptyState
          icon={PiggyBank}
          message="Este ahorro ya no existe."
          action={
            <Link to="/ahorros" className={buttonClass('secondary', 'sm')}>
              Ver mis ahorros
            </Link>
          }
        />
      )}
    </Page>
  )
}

// Cuánto apartar al mes para llegar a tiempo. Es la pregunta que de verdad importa.
function monthlyNeeded(goal: Goal): number | null {
  if (!goal.target_date) return null
  const days = daysUntil(goal.target_date)
  const missing = goal.target_amount - goal.current_amount
  if (days <= 0 || missing <= 0) return null
  return missing / Math.max(days / 30.44, 1)
}

function GoalDetail({ goal }: { goal: Goal }) {
  const { settings } = useSettings()
  const navigate = useNavigate()
  const { accounts, loading: accountsLoading } = useAccounts()
  const { contributions, loading, error } = useGoalContributions(goal.id)
  const [editing, setEditing] = useState(false)
  const [contributing, setContributing] = useState(false)
  const [deleting, setDeleting] = useState<GoalContribution | null>(null)

  const reached = goal.current_amount >= goal.target_amount
  const needed = monthlyNeeded(goal)

  return (
    <Page
      title={goal.name}
      backTo="/ahorros"
      action={
        <IconButton label="Editar ahorro" onClick={() => setEditing(true)}>
          <Pencil size={18} />
        </IconButton>
      }
    >
      <Card className="flex flex-col gap-4 p-5">
        <div>
          <p className="tabular text-4xl font-semibold tracking-tight">
            <CountUp id={`ahorro-${goal.id}`} value={goal.current_amount} currency={settings.currency} />
          </p>
          <p className="tabular mt-1 text-sm text-muted">
            de {formatRounded(goal.target_amount, settings.currency)}
            {goal.target_date && ` · ${formatLongDate(goal.target_date)}`}
          </p>
        </div>
        <Progress
          label={`Avance de ${goal.name}`}
          value={goal.current_amount / goal.target_amount}
          tone={reached ? 'success' : 'neutral'}
        />
        {reached && <p className="text-sm text-success-ink">Buen trabajo. Llegaste a tu meta.</p>}
        {needed && (
          <p className="text-sm text-soft">
            Aparta {formatRounded(needed, settings.currency)} al mes para llegar a tiempo.
          </p>
        )}
        {accounts.length > 0 && <Button onClick={() => setContributing(true)}>Apartar o retirar</Button>}
        {!accountsLoading && accounts.length === 0 && (
          <Link to="/cuentas" className={buttonClass('secondary')}>
            Crea una cuenta para empezar
          </Link>
        )}
      </Card>

      <Section title="Historial">
        {loading && <ListSkeleton rows={3} />}
        {error && <ErrorNote message={error} />}
        {!loading && !error && contributions.length === 0 && (
          <p className="px-1 py-6 text-center text-sm text-muted">Aquí verás el dinero que vayas apartando.</p>
        )}
        {contributions.length > 0 && (
          <ListCard>
            {contributions.map((contribution) => (
              <li key={contribution.id} className="flex min-h-16 items-center gap-3 py-2 pr-1 pl-4">
                <RowContent
                  title={contribution.note || (contribution.amount < 0 ? 'Retiro' : 'Dinero apartado')}
                  subtitle={[formatShortDate(contribution.date), contribution.account_name].filter(Boolean).join(' · ')}
                  value={formatCurrency(contribution.amount, settings.currency)}
                />
                <IconButton label="Eliminar del historial" onClick={() => setDeleting(contribution)}>
                  <Trash2 size={16} />
                </IconButton>
              </li>
            ))}
          </ListCard>
        )}
      </Section>

      {editing && (
        <GoalSheet
          goal={goal}
          onClose={() => setEditing(false)}
          onDeleted={() => navigate('/ahorros', { replace: true })}
        />
      )}
      {contributing && <ContributionSheet goal={goal} accounts={accounts} onClose={() => setContributing(false)} />}
      {deleting && (
        <ConfirmSheet
          title="Eliminar del historial"
          message={`Se quitarán ${formatCurrency(Math.abs(deleting.amount), settings.currency)} de este ahorro y la cuenta se ajustará.`}
          confirmLabel="Eliminar"
          success="Eliminado"
          onConfirm={() => deleteContribution(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </Page>
  )
}
