import { CalendarCheck, CalendarDays, Sparkles } from 'lucide-react'
import { capitalize } from '../../utils/date'
import { cn } from '../../utils/cn'

const CARDS = [
  {
    key: 'events',
    label: 'Eventos del mes',
    hint: 'planes compartidos',
    icon: CalendarDays,
    accent: 'text-grape',
    bubble: 'bg-grape-soft',
  },
  {
    key: 'available',
    label: 'Días con gente libre',
    hint: 'al menos una persona',
    icon: Sparkles,
    accent: 'text-mint',
    bubble: 'bg-mint-soft',
  },
  {
    key: 'mine',
    label: 'Tus días libres',
    hint: 'marcados por vos',
    icon: CalendarCheck,
    accent: 'text-coral',
    bubble: 'bg-coral-soft',
  },
]

export function StatsRow({ eventsCount, availableDays, myFreeDays, monthName, daysInMonth }) {
  const values = {
    events: eventsCount,
    available: availableDays,
    mine: myFreeDays,
  }

  return (
    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {CARDS.map((card, index) => {
        const Icon = card.icon
        return (
          <div
            key={card.key}
            className="relative animate-rise overflow-hidden rounded-3xl border border-white/80 bg-white/65 p-4 shadow-soft backdrop-blur-sm"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-ink-faint">
                  {card.label}
                </p>
                <p className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-[32px] font-extrabold leading-none tracking-[-0.04em] text-ink">
                    {values[card.key]}
                  </span>
                  <span className="text-[10px] font-medium text-ink-faint">
                    {card.key === 'mine' ? `de ${daysInMonth}` : capitalize(monthName)}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-ink-soft">{card.hint}</p>
              </div>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', card.bubble, card.accent)}>
                <Icon className="size-[18px]" strokeWidth={2.2} />
              </span>
            </div>
            <div
              className={cn(
                'pointer-events-none absolute -bottom-8 -right-6 size-20 rounded-full opacity-40 blur-xl',
                card.bubble,
              )}
            />
          </div>
        )
      })}
    </div>
  )
}
