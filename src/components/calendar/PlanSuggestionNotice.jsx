import { Sparkles } from 'lucide-react'
import { WEEKDAY_SHORT, parseISODate } from '../../utils/date'

const MAX_CHIPS = 3

function dayLabel(iso) {
  const date = parseISODate(iso)
  return `${WEEKDAY_SHORT[(date.getDay() + 6) % 7]} ${date.getDate()}`
}

/**
 * Aviso colectivo: días del mes donde hay gente suficiente libre y todavía
 * no hay ningún plan. Sirve como disparador para organizar algo.
 */
export function PlanSuggestionNotice({ days, totalPeople, onSelectDay }) {
  if (!days || days.length === 0) return null

  const visible = days.slice(0, MAX_CHIPS)
  const hidden = days.length - visible.length

  return (
    <section
      className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-sun/40 bg-gradient-to-r from-sun-soft/80 via-white/70 to-white/60 px-4 py-3.5 shadow-soft"
      aria-label="Días buenos para armar un plan"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-sun text-[#8a5a05] shadow-chip">
        <Sparkles className="size-[18px]" strokeWidth={2.4} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-bold leading-tight text-ink sm:text-[13px]">
          Se viene un buen momento para armar algo
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-ink-soft">
          Hay días con el grupo libre y sin plan todavía. Tocá uno para verlo.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {visible.map((day) => (
          <button
            key={day.iso}
            type="button"
            onClick={() => onSelectDay(day.iso)}
            className="inline-flex items-center gap-1.5 rounded-full border border-sun/45 bg-white/85 px-2.5 py-1.5 text-[11px] font-bold text-[#8a5a05] transition hover:-translate-y-0.5 hover:border-sun hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun"
            aria-label={`${dayLabel(day.iso)}: ${day.availableCount} de ${totalPeople} libres. Ver el día.`}
          >
            {dayLabel(day.iso)}
            <span className="rounded-full bg-sun-soft px-1.5 py-0.5 text-[9px] font-bold">
              {day.availableCount}/{totalPeople}
            </span>
          </button>
        ))}
        {hidden > 0 ? (
          <span className="text-[10px] font-semibold text-ink-faint">+{hidden} más</span>
        ) : null}
      </div>
    </section>
  )
}
