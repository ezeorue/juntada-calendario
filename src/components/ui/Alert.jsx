import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { cn } from '../../utils/cn'

const TONES = {
  error: {
    wrapper: 'border-coral/25 bg-coral-soft/70 text-[#a33249]',
    icon: CircleAlert,
  },
  success: {
    wrapper: 'border-mint/25 bg-mint-soft/80 text-[#0b7357]',
    icon: CircleCheck,
  },
  info: {
    wrapper: 'border-grape/20 bg-grape-soft/80 text-grape-deep',
    icon: Info,
  },
  warning: {
    wrapper: 'border-sun/35 bg-sun-soft/80 text-[#8a5a05]',
    icon: CircleAlert,
  },
}

export function Alert({ tone = 'error', children, className }) {
  const config = TONES[tone] ?? TONES.info
  const Icon = config.icon
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[13px] font-medium leading-relaxed',
        config.wrapper,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={2.2} />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
