import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext } from './toast'

const DURATION = 2500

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
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-8"
      >
        {toast && (
          <p
            key={toast.id}
            className="animate-fade-in rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-on-accent"
          >
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  )
}
