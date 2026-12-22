import { useState } from 'react'
import { ColorField, Segmented, TextField } from '../../../components/ui/fields'
import { FormSheet } from '../../../components/ui/FormSheet'
import { FormError } from '../../../lib/FormError'
import { createCategory, deleteCategory, updateCategory } from '../api/categories'
import { IconField } from './IconField'
import type { Category, CategoryType } from '../types'

const DEFAULT_COLOR = '#817768'

export function CategorySheet({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? '')
  const [type, setType] = useState<CategoryType>(category?.type ?? 'gasto')
  const [color, setColor] = useState(category?.color ?? DEFAULT_COLOR)
  const [icon, setIcon] = useState(category?.icon ?? null)

  async function handleSubmit() {
    if (!name.trim()) throw new FormError('Escribe un nombre.')
    const input = { name: name.trim(), type, color, icon }
    if (category) await updateCategory(category.id, input)
    else await createCategory(input)
  }

  return (
    <FormSheet
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      submitLabel={category ? 'Guardar cambios' : 'Crear categoría'}
      success={category ? 'Categoría actualizada' : 'Categoría creada'}
      onClose={onClose}
      onSubmit={handleSubmit}
      remove={
        category
          ? {
              question: `¿Eliminar "${category.name}"? Tus movimientos se conservan, pero quedan sin categoría.`,
              success: 'Categoría eliminada',
              action: () => deleteCategory(category.id),
            }
          : undefined
      }
    >
      <Segmented
        label="Tipo"
        value={type}
        options={[
          { value: 'gasto', label: 'Gasto' },
          { value: 'ingreso', label: 'Ingreso' },
        ]}
        onChange={setType}
      />
      <TextField
        label="Nombre"
        placeholder="Ej. Supermercado"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <IconField name={name} color={color} value={icon} onChange={setIcon} />
      <ColorField value={color} onChange={setColor} />
    </FormSheet>
  )
}
