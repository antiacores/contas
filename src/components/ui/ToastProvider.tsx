import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext } from './toast'

const DURATION = 2500 // igual que animate-toast en index.css

// Aviso breve que confirma que algo se guardó y desaparece solo.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const showToast = useCallback((message: string) => setToast({ id: Date.now(), message }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), DURATION)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-8"
      >
        {toast && (
          <p
            key={toast.id}
            className="animate-toast glass-dark flex items-center gap-2 rounded-full py-2.5 pr-5 pl-4 text-sm font-medium text-on-accent"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 8.5 6.5 12 13 4.5"
                pathLength={1}
                className="animate-draw"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  )
}
