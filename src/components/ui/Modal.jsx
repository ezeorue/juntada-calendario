import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { cn } from '../../utils/cn'

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  variant = 'center',
  hideClose = false,
  className,
  bodyClassName,
}) {
  const panelRef = useRef(null)
  const titleId = useRef(`modal-title-${Math.random().toString(36).slice(2, 9)}`)
  const descriptionId = useRef(`modal-desc-${Math.random().toString(36).slice(2, 9)}`)

  useEscapeKey(() => onClose?.(), open)
  useBodyScrollLock(open)

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const timer = setTimeout(() => {
      const target =
        panelRef.current?.querySelector('[data-autofocus]') ??
        panelRef.current?.querySelector(FOCUSABLE)
      target?.focus?.()
    }, 60)

    return () => {
      clearTimeout(timer)
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus?.()
    }
  }, [open])

  if (!open) return null

  const handleKeyDown = (event) => {
    if (event.key !== 'Tab' || !panelRef.current) return
    const nodes = Array.from(panelRef.current.querySelectorAll(FOCUSABLE)).filter(
      (node) => node.offsetParent !== null,
    )
    if (nodes.length === 0) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[100] flex justify-center px-0 sm:px-4',
        variant === 'sheet' ? 'items-end sm:items-center' : 'items-center px-4 py-4',
      )}
    >
      <div
        className="absolute inset-0 animate-fade bg-ink/40 backdrop-blur-[3px]"
        onClick={() => onClose?.()}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId.current : undefined}
        aria-describedby={description ? descriptionId.current : undefined}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative z-10 flex max-h-[92dvh] w-full animate-pop flex-col overflow-hidden border border-white/70 bg-surface shadow-float',
          variant === 'sheet'
            ? 'rounded-t-[2rem] sm:mb-0 sm:rounded-[2rem]'
            : 'rounded-[2rem]',
          SIZES[size],
          className,
        )}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-grape-soft/60 to-transparent" />
        {variant === 'sheet' ? (
          <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-line sm:hidden" />
        ) : null}

        {title ? (
          <header className="relative flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
            <div>
              <h2
                id={titleId.current}
                className="text-xl font-bold tracking-[-0.02em] text-ink sm:text-[22px]"
              >
                {title}
              </h2>
              {description ? (
                <p id={descriptionId.current} className="mt-1 text-sm leading-relaxed text-ink-soft">
                  {description}
                </p>
              ) : null}
            </div>
            {hideClose ? null : (
              <button
                type="button"
                onClick={() => onClose?.()}
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/70 text-ink-soft transition hover:bg-white hover:text-ink"
                aria-label="Cerrar"
              >
                <X className="size-[18px]" />
              </button>
            )}
          </header>
        ) : null}

        <div className={cn('relative flex-1 overflow-y-auto px-5 py-4 sm:px-6', bodyClassName)}>
          {children}
        </div>

        {footer ? (
          <footer className="relative border-t border-line/80 bg-white/50 px-5 py-4 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
