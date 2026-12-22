import { ChevronRight } from 'lucide-react'
import { ADJUST_ITEMS, INSIGHT_ITEMS, PLANNING_ITEMS } from '../../components/navItems'
import { ListCard, Page, RowLink } from '../../components/ui/layout'

// En el celular, todo lo que no cabe en la barra de abajo.
export function MorePage() {
  return (
    <Page title="Más">
      {[PLANNING_ITEMS, INSIGHT_ITEMS, ADJUST_ITEMS].map((items) => (
        <ListCard key={items[0].to}>
          {items.map((item) => (
            <li key={item.to}>
              <RowLink
                to={item.to}
                leading={<item.icon size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />}
                title={item.label}
                subtitle={item.description}
                value={<ChevronRight size={18} aria-hidden="true" className="text-muted" />}
              />
            </li>
          ))}
        </ListCard>
      ))}
    </Page>
  )
}
