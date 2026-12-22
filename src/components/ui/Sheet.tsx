import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './Button'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

// Ventana de la app: hoja que sube desde abajo en el celular y ventana centrada
// en escritorio. Usa <dialog> nativo, que ya trae lo difícil de accesibilidad:
// atrapa el foco, cierra con Escape y devuelve el foco al botón que la abrió.
export function Sheet({ title, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    // `autoFocus` de React corre antes de abrir el <dialog> y se pierde; por eso
    // el campo que debe recibir el foco se marca con data-autofocus.
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.documentElement.style.overflow = ''
    }
  }, [])

  // En iOS el teclado tapa lo que está fijo abajo: se sube la hoja su misma altura.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    function update() {
      const keyboard = Math.max(window.innerHeight - viewport!.height - viewport!.offsetTop, 0)
      ref.current?.style.setProperty('--keyboard', `${keyboard}px`)
      ref.current?.style.setProperty('--visible-height', `${viewport!.height}px`)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose() // toque en el fondo
      }}
      className="sheet fixed inset-x-0 top-auto bottom-(--keyboard,0px) m-0 max-h-[calc(var(--visible-height,100dvh)-2rem)] w-full max-w-none overflow-hidden rounded-t-modal bg-canvas text-ink sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-modal"
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-center justify-between py-2 pr-2 pl-5 sm:pt-3 sm:pr-3 sm:pl-6">
          <h2 id={titleId} className="truncate text-[17px] font-semibold">
            {title}
          </h2>
          <IconButton label="Cerrar" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6">{children}</div>
      </div>
    </dialog>
  )
}
