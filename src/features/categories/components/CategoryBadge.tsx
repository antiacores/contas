import type { CSSProperties } from 'react'
import { resolveIcon } from '../icons'

interface CategoryBadgeProps {
  name: string
  icon?: string | null
  color?: string | null
}

// Icono de una categoría sobre un círculo con su color, muy suave.
export function CategoryBadge({ name, icon, color }: CategoryBadgeProps) {
  const { Icon } = resolveIcon(icon, name)
  return (
    <span
      aria-hidden="true"
      className="category-tint flex size-10 shrink-0 items-center justify-center rounded-full"
      style={{ '--category': color } as CSSProperties}
    >
      <Icon size={18} strokeWidth={1.75} />
    </span>
  )
}
