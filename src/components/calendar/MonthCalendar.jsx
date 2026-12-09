import { useMemo } from 'react'
import { WEEKDAY_SHORT, buildMonthDays } from '../../utils/date'
import { availabilitySummary, isPlanSuggestion } from '../../utils/availability'
import { CalendarDayCell } from './CalendarDayCell'
import { Skeleton } from '../ui/Skeleton'

export function MonthCalendar({
  view,
  selectedDate,
  today,
  eventsByDate,
  availabilitiesByDate,
  profileById,
  myAvailabilitySet,
  availabilityMode,
  loading,
  onSelectDate,
  onOpenEvent,
  onQuickCreate,
  onToggleAvailability,
}) {
  const days = useMemo(() => buildMonthDays(view.year, view.month), [view.year, view.month])

  const decoratedEvents = useMemo(() => {
    const map = new Map()
    for (const [iso, list] of eventsByDate) {
      map.set(
        iso,
        list.map((event) => ({
          ...event,
          user_color: profileById.get(event.user_id)?.color ?? '#7C5CFF',
        })),
      )
    }
    return map
  }, [eventsByDate, profileById])

  return (
    <div className="px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
      <div className="mb-1.5 grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEKDAY_SHORT.map((label, index) => (
          <div
            key={label}
            className={`py-1 text-center text-[9px] font-bold uppercase tracking-[0.12em] sm:text-[10px] ${
              index >= 5 ? 'text-coral/70' : 'text-ink-faint'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5" aria-label="Cargando calendario">
          {Array.from({ length: 42 }, (_, index) => (
            <Skeleton
              key={index}
              className="min-h-[78px] rounded-2xl sm:min-h-[114px]"
              style={{ animationDelay: `${(index % 7) * 40}ms` }}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {days.map((day) => {
            const availableRows = availabilitiesByDate.get(day.iso) ?? []
            const availableProfiles = availableRows
              .map((row) => profileById.get(row.user_id))
              .filter(Boolean)
              .sort((a, b) => a.username.localeCompare(b.username, 'es'))
            const availableSummary = availabilitySummary(availableRows, profileById)
            const dayEvents = decoratedEvents.get(day.iso) ?? []
            const suggestedPlan =
              day.iso >= today &&
              isPlanSuggestion({
                availableCount: availableProfiles.length,
                totalPeople: profileById.size,
                eventsCount: dayEvents.length,
              })

            return (
              <CalendarDayCell
                key={day.iso}
                day={day}
                events={dayEvents}
                availableProfiles={availableProfiles}
                availableSummary={availableSummary}
                suggestedPlan={suggestedPlan}
                isToday={day.iso === today}
                isSelected={day.iso === selectedDate}
                inMonth={day.inMonth}
                availabilityMode={availabilityMode}
                isMine={myAvailabilitySet.has(day.iso)}
                onSelect={onSelectDate}
                onOpenEvent={onOpenEvent}
                onQuickCreate={onQuickCreate}
                onToggleAvailability={onToggleAvailability}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
