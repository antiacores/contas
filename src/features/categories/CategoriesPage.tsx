import { useState } from 'react'
import { Plus, Tag } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { ListCard, Page, RowButton, Section } from '../../components/ui/layout'
import { EmptyState, ErrorNote, ListSkeleton } from '../../components/ui/states'
import { errorMessage } from '../../lib/errors'
import { refreshAll } from '../../lib/queryClient'
import { createCategories } from './api/categories'
import { CategorySheet } from './components/CategorySheet'
import { SUGGESTED_CATEGORIES, type Category } from './types'
import { useCategories } from './useCategories'

export function CategoriesPage() {
  const { categories, loading, error } = useCategories()
  const [sheet, setSheet] = useState<{ category: Category | null } | null>(null)
  const [seeding, setSeeding] = useState(false)
  const [seedError, setSeedError] = useState<string | null>(null)

  const groups = [
    { title: 'Gastos', items: categories.filter((category) => category.type === 'gasto') },
    { title: 'Ingresos', items: categories.filter((category) => category.type === 'ingreso') },
  ].filter((group) => group.items.length > 0)

  async function handleSeed() {
    setSeeding(true)
    setSeedError(null)
    try {
      await createCategories(SUGGESTED_CATEGORIES)
      await refreshAll()
    } catch (err) {
      setSeedError(errorMessage(err, 'No se pudieron agregar las categorías.'))
    } finally {
      setSeeding(false)
    }
  }

  return (
    <Page
      title="Categorías"
      action={
        categories.length > 0 && (
          <Button size="sm" onClick={() => setSheet({ category: null })}>
            <Plus size={18} aria-hidden="true" />
            Nueva
          </Button>
        )
      }
    >
      {loading && <ListSkeleton />}
      {(error ?? seedError) && <ErrorNote message={(error ?? seedError)!} />}

      {!loading && !error && categories.length === 0 && (
        <EmptyState
          icon={Tag}
          message="Las categorías te dicen en qué se va tu dinero. Empieza con las más comunes y ajústalas después."
          action={
            <div className="flex flex-col gap-2">
              <Button onClick={handleSeed} disabled={seeding}>
                {seeding ? 'Agregando…' : 'Usar las sugeridas'}
              </Button>
              <Button variant="ghost" onClick={() => setSheet({ category: null })}>
                Crear una propia
              </Button>
            </div>
          }
        />
      )}

      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          <ListCard>
            {group.items.map((category) => (
              <li key={category.id}>
                <RowButton
                  onClick={() => setSheet({ category })}
                  leading={
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                  }
                  title={category.name}
                />
              </li>
            ))}
          </ListCard>
        </Section>
      ))}

      {sheet && <CategorySheet category={sheet.category} onClose={() => setSheet(null)} />}
    </Page>
  )
}
