import { LoaderCircle } from 'lucide-react'
import { cn } from '../../utils/cn'

const VARIANTS = {
  primary:
    'bg-ink text-white shadow-[0_14px_26px_-16px_rgba(36,31,51,0.9)] hover:-translate-y-0.5 hover:bg-grape hover:shadow-[0_18px_30px_-16px_rgba(109,74,255,0.75)]',
  accent:
    'bg-grape text-white shadow-[0_14px_26px_-16px_rgba(109,74,255,0.95)] hover:-translate-y-0.5 hover:bg-grape-deep',
  soft: 'border border-line bg-white/85 text-ink shadow-chip hover:-translate-y-0.5 hover:border-ink-faint/40 hover:bg-white',
  ghost: 'text-ink-soft hover:bg-white/70 hover:text-ink',
  mint: 'bg-mint text-white shadow-[0_14px_26px_-16px_rgba(26,175,132,0.9)] hover:-translate-y-0.5 hover:bg-mint/90',
  danger: 'bg-coral text-white shadow-[0_14px_26px_-16px_rgba(255,114,136,0.9)] hover:bg-coral/90',
}

const SIZES = {
  sm: 'h-9 gap-1.5 rounded-xl px-3 text-[13px]',
  md: 'h-11 gap-2 rounded-2xl px-4 text-sm',
  lg: 'h-12 gap-2 rounded-2xl px-5 text-[15px]',
  icon: 'size-10 rounded-xl',
  iconSm: 'size-8 rounded-lg',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  )
}
