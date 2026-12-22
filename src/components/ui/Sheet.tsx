import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { X } from 'lucide-react'
import { prefersReducedMotion } from '../../lib/motion'
import { IconButton } from './Button'

const CLOSE_MS = 220 // igual que sheet-down en index.css
const DISMISS_DISTANCE = 110
const DISMISS_SPEED = 0.6 // píxeles por milisegundo

interface SheetProps {
  title: string
  onClose: () => void // se llama cuando la hoja ya terminó de salir
  closing?: boolean // la cierra desde afuera, con la misma animación
  children: ReactNode
}

// Ventana de la app: hoja de vidrio que sube desde abajo en el celular y ventana
// centrada en escritorio. Usa <dialog> nativo, que ya trae lo difícil de
// accesibilidad: atrapa el foco, cierra con Escape y devuelve el foco al botón que
// la abrió.
export function Sheet({ title, onClose, closing = false, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const drag = useRef<{ startY: number; startTime: number } | null>(null)
  const titleId = useId()
  const [dismissed, setDismissed] = useState(false)
  const isLeaving = closing || dismissed
  const finish = useEffectEvent(onClose)

  useEffect(() => {
    if (!isLeaving) return
    const timer = setTimeout(() => finish(), prefersReducedMotion() ? 0 : CLOSE_MS)
    return () => clearTimeout(timer)
  }, [isLeaving])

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

  // En el celular la hoja se puede jalar hacia abajo desde el título para cerrarla.
  function startDrag(event: PointerEvent<HTMLElement>) {
    const isButton = (event.target as HTMLElement).closest('button') !== null
    if (isButton || isLeaving || matchMedia('(min-width: 640px)').matches) return
    drag.current = { startY: event.clientY, startTime: event.timeStamp }
    event.currentTarget.setPointerCapture(event.pointerId)
    ref.current!.style.transition = 'none'
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    if (!drag.current) return
    ref.current!.style.translate = `0 ${Math.max(event.clientY - drag.current.startY, 0)}px`
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    if (!drag.current) return
    const distance = event.clientY - drag.current.startY
    const speed = distance / Math.max(event.timeStamp - drag.current.startTime, 1)
    drag.current = null
    ref.current!.style.transition = ''
    const isDismissed =
      event.type === 'pointerup' && (distance > DISMISS_DISTANCE || (distance > 30 && speed > DISMISS_SPEED))
    if (isDismissed) setDismissed(true)
    else ref.current!.style.translate = ''
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-closing={isLeaving || undefined}
      onCancel={(event) => {
        event.preventDefault()
        setDismissed(true)
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setDismissed(true) // toque en el fondo
      }}
      className="sheet glass-sheet fixed inset-x-0 top-auto bottom-(--keyboard,0px) m-0 max-h-[calc(var(--visible-height,100dvh)-2rem)] w-full max-w-none overflow-hidden rounded-t-modal text-ink sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-modal"
    >
      <div className="flex max-h-[inherit] flex-col">
        <div
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="touch-none sm:touch-auto"
        >
          <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-9 rounded-full bg-line-strong sm:hidden" />
          <div className="flex items-center justify-between pr-2 pb-2 pl-5 sm:pt-3 sm:pr-3 sm:pl-6">
            <h2 id={titleId} className="truncate text-[17px] font-semibold">
              {title}
            </h2>
            <IconButton label="Cerrar" onClick={() => setDismissed(true)}>
              <X size={20} />
            </IconButton>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6">{children}</div>
      </div>
    </dialog>
  )
}
