import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../utils/cn'

const ToastContext = createContext(null)

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const TONES = {
  success: 'border-mint/25 bg-mint-soft/90 text-mint',
  error: 'border-coral/25 bg-coral-soft/90 text-coral',
  info: 'border-grape/20 bg-grape-soft/90 text-grape',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const counter = useRef(0)

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback(
    (type, message, options = {}) => {
      const id = `toast-${counter.current++}`
      const toast = {
        id,
        type,
        message: String(message ?? ''),
        description: options.description ? String(options.description) : null,
      }
      setToasts((current) => [...current.slice(-3), toast])
      const timer = setTimeout(() => remove(id), options.duration ?? 3800)
      timers.current.set(id, timer)
      return id
    },
    [remove],
  )

  useEffect(() => {
    const activeTimers = timers.current
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer)
      activeTimers.clear()
    }
  }, [])

  const toast = useMemo(
    () => ({
      success: (message, options) => push('success', message, options),
      error: (message, options) => push('error', message, options),
      info: (message, options) => push('info', message, options),
      dismiss: remove,
    }),
    [push, remove],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[120] flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-auto sm:right-5 sm:left-auto sm:top-5 sm:items-end sm:px-0 sm:pb-0"
          aria-live="polite"
        >
          {toasts.map((item) => {
            const Icon = ICONS[item.type] ?? Info
            return (
              <div
                key={item.id}
                role="status"
                className="pointer-events-auto flex w-full max-w-sm animate-slide-up items-start gap-3 rounded-2xl border border-white/80 bg-surface/95 p-3.5 shadow-float backdrop-blur-xl"
              >
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl border', TONES[item.type])}>
                  <Icon className="size-[18px]" strokeWidth={2.2} />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm font-semibold leading-snug text-ink">{item.message}</p>
                  {item.description ? (
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{item.description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className="rounded-lg p-1 text-ink-faint transition hover:bg-canvas hover:text-ink"
                  aria-label="Cerrar notificación"
                >
                  <X className="size-4" />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast debe usarse dentro de ToastProvider')
  return context
}
