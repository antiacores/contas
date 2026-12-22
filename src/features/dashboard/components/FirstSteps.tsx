import { useState } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { ListCard, RowButton, RowLink } from '../../../components/ui/layout'
import { AccountSheet } from '../../accounts/components/AccountSheet'
import { useCategories } from '../../categories/useCategories'

// Lo que ve una persona nueva: dos pasos y listo, en vez de tarjetas en ceros.
export function FirstSteps() {
  const { categories } = useCategories()
  const [creatingAccount, setCreatingAccount] = useState(false)
  const hasCategories = categories.length > 0

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <p className="px-1 text-[17px] text-soft">Dos pasos y tus finanzas empiezan a estar en orden.</p>
      <ListCard>
        <li>
          <RowButton
            onClick={() => setCreatingAccount(true)}
            leading={<Step>1</Step>}
            title="Agrega una cuenta"
            subtitle="Tu nómina, una tarjeta o efectivo"
            value={<ChevronRight size={18} aria-hidden="true" className="text-muted" />}
          />
        </li>
        <li>
          <RowLink
            to="/categorias"
            leading={<Step>{hasCategories ? <Check size={16} aria-label="Listo" /> : 2}</Step>}
            title="Elige tus categorías"
            subtitle="Usa las sugeridas o crea las tuyas"
            value={<ChevronRight size={18} aria-hidden="true" className="text-muted" />}
          />
        </li>
      </ListCard>
      <p className="px-1 text-sm text-muted">Después, el botón + registra un gasto en segundos.</p>
      {creatingAccount && <AccountSheet account={null} onClose={() => setCreatingAccount(false)} />}
    </div>
  )
}

function Step({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sunken text-sm font-semibold text-soft">
      {children}
    </span>
  )
}
