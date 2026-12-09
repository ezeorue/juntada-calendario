import { Check, Plus, Sparkles } from 'lucide-react'
import { normalizeTime } from '../../utils/date'
import { hexToRgba } from '../../utils/colors'
import { cn } from '../../utils/cn'

export function CalendarDayCell({
  day,
  events,
  availableProfiles,
  availableSummary,
  suggestedPlan = false,
  isToday,
  isSelected,
  inMonth,
  availabilityMode,
  isMine,
  onSelect,
  onToggleAvailability,
  onOpenEvent,
  onQuickCreate,
}) {
  const visibleEvents = events.slice(0, 2)
  const availableNames = availableProfiles.map((profile) => profile.username).join(', ')
  const slotSummary = availableSummary || availableNames

  const handleBackgroundClick = () => {
    if (availabilityMode) {
      onToggleAvailability(day.iso)
    } else {
      onSelect(day.iso)
    }
  }

  const ariaLabel = availabilityMode
    ? `${isMine ? 'Desmarcar' : 'Marcar'} disponibilidad el ${day.day} de ${day.date.toLocaleDateString('es', { month: 'long' })}`
    : `Ver el ${day.day} de ${day.date.toLocaleDateString('es', { month: 'long' })}. ${events.length} eventos, ${availableProfiles.length} personas disponibles${slotSummary ? `: ${slotSummary}` : ''}.${suggestedPlan ? ' Buen día para armar un plan.' : ''}`

  return (
    <div
      className={cn(
        'group relative min-h-[78px] overflow-hidden rounded-2xl border p-1.5 transition-all duration-200 sm:min-h-[114px] sm:p-2',
        inMonth ? 'border-white/80 bg-white/70' : 'border-transparent bg-white/30',
        !availabilityMode && 'hover:-translate-y-0.5 hover:border-grape/20 hover:bg-white hover:shadow-soft',
        availabilityMode && 'hover:border-mint/40 hover:bg-mint-soft/40',
        isSelected && !availabilityMode && 'border-grape/30 bg-white ring-2 ring-grape/30',
        isMine && availabilityMode && 'border-mint/40 bg-mint-soft/55',
      )}
    >
      <button
        type="button"
        onClick={handleBackgroundClick}
        className="absolute inset-0 z-0 rounded-2xl"
        aria-label={ariaLabel}
        aria-pressed={availabilityMode ? isMine : undefined}
      />

      <div className="pointer-events-none relative z-10 flex h-full flex-col">
        <div className="flex items-start justify-between gap-1">
          <span
            className={cn(
              'grid size-6 place-items-center rounded-full text-[11px] font-bold tabular-nums transition sm:size-7 sm:text-xs',
              isToday
                ? 'bg-grape text-white shadow-[0_4px_10px_-4px_rgba(109,74,255,0.8)]'
                : inMonth
                  ? 'text-ink'
                  : 'text-ink-faint/60',
              isSelected && !isToday && !availabilityMode && 'bg-grape-soft text-grape',
            )}
          >
            {day.day}
          </span>

          <div className="flex items-center gap-0.5">
            {suggestedPlan ? (
              <span
                className="grid size-4 place-items-center rounded-full bg-sun text-[#8a5a05] sm:size-5"
                title="Buen día para armar un plan"
                aria-label="Buen día para armar un plan"
              >
                <Sparkles className="size-2.5 sm:size-3" strokeWidth={2.6} />
              </span>
            ) : null}
            {isMine && availabilityMode ? (
              <span className="grid size-4 place-items-center rounded-full bg-mint text-white sm:size-5">
                <Check className="size-2.5 sm:size-3" strokeWidth={3} />
              </span>
            ) : null}
            {!availabilityMode ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onQuickCreate(day.iso)
                }}
                className="pointer-events-auto hidden size-5 place-items-center rounded-md bg-canvas/90 text-ink-soft opacity-0 transition hover:bg-grape hover:text-white focus:opacity-100 group-hover:opacity-100 sm:grid"
                aria-label={`Crear evento el ${day.day}`}
                tabIndex={-1}
              >
                <Plus className="size-3" strokeWidth={2.5} />
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-1 hidden space-y-1 sm:block">
          {visibleEvents.map((event) => {
            const color = event.user_color
            return (
              <button
                key={event.id}
                type="button"
                onClick={(clickEvent) => {
                  clickEvent.stopPropagation()
                  onOpenEvent(event)
                }}
                disabled={availabilityMode}
                className={cn(
                  'pointer-events-auto flex w-full min-w-0 items-center gap-1 truncate rounded-md border-l-[3px] px-1.5 py-[3px] text-left text-[10px] font-semibold leading-tight text-ink transition hover:brightness-[0.97] disabled:pointer-events-none',
                  !inMonth && 'opacity-55',
                )}
                style={{
                  backgroundColor: hexToRgba(color, 0.12),
                  borderLeftColor: color,
                }}
                title={`${normalizeTime(event.start_time)} · ${event.title}`}
              >
                <span className="truncate">{event.title}</span>
              </button>
            )
          })}
          {events.length > 2 ? (
            <p className="pl-1 text-[9px] font-semibold text-ink-faint">+{events.length - 2} más</p>
          ) : null}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1 sm:hidden">
          {events.slice(0, 4).map((event) => (
            <span
              key={event.id}
              className="size-1.5 rounded-full"
              style={{ backgroundColor: event.user_color }}
            />
          ))}
          {events.length > 4 ? (
            <span className="text-[8px] font-bold text-ink-faint">+{events.length - 4}</span>
          ) : null}
        </div>

        <div className="mt-auto flex min-h-4 items-center pt-1.5">
          {availableProfiles.length > 0 ? (
            <span
              className="flex items-center -space-x-1"
              title={`${availableProfiles.length} disponibles: ${slotSummary}`}
            >
              {availableProfiles.slice(0, 4).map((profile, index) => (
                <span
                  key={profile.id}
                  className={cn(
                    'size-2.5 rounded-full ring-2 ring-white sm:size-3',
                    index === 3 && 'hidden sm:inline-block',
                    !inMonth && 'opacity-50',
                  )}
                  style={{ backgroundColor: profile.color }}
                />
              ))}
            </span>
          ) : null}
          {availableProfiles.length > 0 ? (
            <span className="ml-auto hidden text-[8px] font-semibold tabular-nums text-ink-faint lg:inline">
              {availableProfiles.length} libre{availableProfiles.length === 1 ? '' : 's'}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
