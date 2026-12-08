import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Check, CircleAlert, X } from 'lucide-react'

type Tone = 'success' | 'error'
type ToastItem = { id: number; message: string; tone: Tone }

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => undefined)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), [])

  const show = useCallback(
    (message: string, tone: Tone = 'success') => {
      const id = nextId.current++
      setToasts((all) => [...all.slice(-2), { id, message, tone }])
      window.setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 3500)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex max-w-md animate-toast-in items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium shadow-[var(--shadow-lifted)] ${
              toast.tone === 'error' ? 'bg-terracotta-dark text-paper-light' : 'bg-ink text-paper-light'
            }`}
          >
            {toast.tone === 'error' ? <CircleAlert size={18} aria-hidden /> : <Check size={18} aria-hidden />}
            <span>{toast.message}</span>
            <button type="button" onClick={() => dismiss(toast.id)} className="-mr-1 rounded-full p-1 hover:bg-white/15" aria-label="Dismiss">
              <X size={14} aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
