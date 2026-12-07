import { CalendarCheck, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel } from '../../utils/date'
import { cn } from '../../utils/cn'

export function CalendarToolbar({
  year,
  month,
  onPrev,
  onNext,
  onToday,
  availabilityMode,
  onToggleAvailability,
  availabilityCount,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 px-4 py-4 sm:px-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-faint">
          Calendario del grupo
        </p>
        <h2 className="mt-0.5 font-display text-[30px] leading-[1.05] tracking-[-0.01em] text-ink sm:text-[34px]">
          {monthLabel(year, month)}
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-xl border border-line bg-white/75 p-1 shadow-chip">
          <button
            type="button"
            onClick={onPrev}
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-canvas hover:text-ink"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="size-[18px]" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-ink-soft transition hover:bg-canvas hover:text-ink"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={onNext}
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-canvas hover:text-ink"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="size-[18px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleAvailability}
          aria-pressed={availabilityMode}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-[12px] font-bold transition-all',
            availabilityMode
              ? 'border-mint/30 bg-mint text-white shadow-[0_10px_20px_-12px_rgba(26,175,132,0.9)]'
              : 'border-line bg-white/75 text-ink-soft shadow-chip hover:border-mint/30 hover:text-mint',
          )}
        >
          {availabilityMode ? <Check className="size-4" strokeWidth={3} /> : <CalendarCheck className="size-4" />}
          <span>{availabilityMode ? 'Listo' : 'Disponibilidad'}</span>
          {availabilityMode && availabilityCount > 0 ? (
            <span className="grid min-w-5 place-items-center rounded-full bg-white/25 px-1 py-0.5 text-[10px] tabular-nums">
              {availabilityCount}
            </span>
          ) : null}
        </button>
      </div>
    </div>
  )
}

export function AvailabilityHint({ count, monthName, onDone }) {
  return (
    <div className="mx-3 mt-3 flex items-center gap-2.5 rounded-2xl border border-mint/25 bg-mint-soft/60 px-3.5 py-2.5 text-mint sm:mx-4">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-mint/15">
        <CalendarCheck className="size-4" />
      </span>
      <p className="text-[12px] font-semibold leading-snug text-[#0b7357]">
        Tocá los días para marcar tu disponibilidad.{' '}
        <span className="font-medium text-[#0b7357]/75">
          {count > 0 ? `${count} ${count === 1 ? 'fecha marcada' : 'fechas marcadas'} en ${monthName}.` : 'Se guarda al instante.'}
        </span>
      </p>
      <button
        type="button"
        onClick={onDone}
        className="ml-auto shrink-0 rounded-lg bg-white/70 px-2.5 py-1.5 text-[11px] font-bold text-[#0b7357] transition hover:bg-white"
      >
        Listo
      </button>
    </div>
  )
}
