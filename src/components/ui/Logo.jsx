import { CalendarDays } from 'lucide-react'
import { cn } from '../../utils/cn'

export function Logo({ className, markClassName, wordmarkClassName, showWordmark = true }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid size-10 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-grape via-[#9b6bff] to-coral text-white shadow-[0_10px_22px_-12px_rgba(109,74,255,0.9)]',
          markClassName,
        )}
        aria-hidden="true"
      >
        <CalendarDays className="size-[21px]" strokeWidth={2.2} />
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-canvas bg-sun" />
      </span>
      {showWordmark ? (
        <span className={cn('text-[21px] font-extrabold leading-none tracking-[-0.04em] text-ink', wordmarkClassName)}>
          juntada<span className="text-grape">.</span>
        </span>
      ) : null}
    </div>
  )
}
