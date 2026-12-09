import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CalendarCheck,
  CalendarDays,
  Check,
  Coffee,
  Moon,
  Plus,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { useCalendar } from '../../contexts/CalendarContext'
import { useToast } from '../../contexts/ToastContext'
import { readableError } from '../../services/errors'
import {
  MONTH_NAMES,
  WEEKDAY_LONG,
  parseISODate,
  todayISO,
} from '../../utils/date'
import { cn } from '../../utils/cn'
import { availabilitySlotLabel, isPlanSuggestion } from '../../utils/availability'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import { EventCard } from '../events/EventCard'

export function DayDetailPanel({
  dateISO,
  onClose,
  onCreateEvent,
  onEditEvent,
  className,
}) {
  const {
    eventsByDate,
    availabilitiesByDate,
    profileById,
    profiles,
    me,
    myAvailabilityByDate,
    myAvailabilitySet,
    toggleAvailability,
    updateMyAvailability,
    attendeesByEvent,
    myAttendanceSet,
    toggleAttendance,
    deleteEvent,
    loading,
  } = useCalendar()
  const toast = useToast()

  const date = parseISODate(dateISO)
  const events = eventsByDate.get(dateISO) ?? []
  const availableRows = availabilitiesByDate.get(dateISO) ?? []
  const availableIds = new Set(availableRows.map((row) => row.user_id))
  const myRow = myAvailabilityByDate.get(dateISO) ?? null
  const isAvailable = myAvailabilitySet.has(dateISO)
  const lunch = Boolean(myRow?.available_lunch)
  const dinner = Boolean(myRow?.available_dinner)
  const isToday = dateISO === todayISO()
  const isPast = dateISO < todayISO()
  const suggestion = !isPast && isPlanSuggestion({
    availableCount: availableRows.length,
    totalPeople: profiles.length,
    eventsCount: events.length,
  })
  const [availabilityBusy, setAvailabilityBusy] = useState(false)
  const [noteDraft, setNoteDraft] = useState(myRow?.note ?? '')
  const [noteStatus, setNoteStatus] = useState('idle')
  const noteSavedRef = useRef(myRow?.note ?? '')
  const noteTimerRef = useRef(null)
  const saveNoteRef = useRef(null)

  const sortedProfiles = [...profiles].sort((a, b) => {
    const aAvailable = availableIds.has(a.id) ? 0 : 1
    const bAvailable = availableIds.has(b.id) ? 0 : 1
    if (aAvailable !== bAvailable) return aAvailable - bAvailable
    return a.username.localeCompare(b.username, 'es')
  })

  const handleToggleAvailability = async () => {
    if (availabilityBusy) return
    setAvailabilityBusy(true)
    try {
      await toggleAvailability(dateISO)
    } catch {
      // El provider ya muestra el error.
    } finally {
      setAvailabilityBusy(false)
    }
  }

  // Al cambiar de día (o de estado) el borrador sigue a la fila real.
  useEffect(() => {
    const incoming = myAvailabilityByDate.get(dateISO)?.note ?? ''
    noteSavedRef.current = incoming
    setNoteDraft(incoming)
    setNoteStatus('idle')
    window.clearTimeout(noteTimerRef.current)
    // Solo nos interesa reaccionar al día y a si está disponible.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateISO, isAvailable])

  const persistNote = useCallback(
    async (value) => {
      if (!myRow) return
      const normalized = String(value ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 100)

      if (normalized === noteSavedRef.current) {
        setNoteStatus('idle')
        return
      }

      setNoteStatus('saving')
      try {
        await updateMyAvailability(dateISO, { note: normalized })
        noteSavedRef.current = normalized
        setNoteStatus('saved')
        window.setTimeout(() => setNoteStatus('idle'), 1600)
      } catch {
        setNoteStatus('idle')
      }
    },
    [myRow, dateISO, updateMyAvailability],
  )
  saveNoteRef.current = persistNote

  // Guardado automático con pausa corta mientras se escribe.
  useEffect(() => {
    if (!isAvailable) return undefined
    if (noteDraft.replace(/\s+/g, ' ').trim() === noteSavedRef.current) return undefined
    const timer = window.setTimeout(() => {
      saveNoteRef.current?.(noteDraft)
    }, 700)
    noteTimerRef.current = timer
    return () => window.clearTimeout(timer)
  }, [noteDraft, isAvailable])

  const handleNoteBlur = () => {
    window.clearTimeout(noteTimerRef.current)
    if (!isAvailable) return
    if (noteDraft.replace(/\s+/g, ' ').trim() === noteSavedRef.current) return
    saveNoteRef.current?.(noteDraft)
  }

  const handleSlotToggle = async (slot) => {
    if (!myRow) return
    const nextLunch = slot === 'lunch' ? !lunch : lunch
    const nextDinner = slot === 'dinner' ? !dinner : dinner
    if (!nextLunch && !nextDinner) return
    try {
      await updateMyAvailability(dateISO, { lunch: nextLunch, dinner: nextDinner })
    } catch {
      // El provider ya muestra el error.
    }
  }

  const handleDelete = async (event) => {
    try {
      await deleteEvent(event.id)
      toast.success('Evento eliminado.')
    } catch (cause) {
      toast.error(readableError(cause, 'No pudimos eliminar el evento.'))
      throw cause
    }
  }

  return (
    <div className={cn('flex flex-col', className)}>
      <header className="relative overflow-hidden border-b border-line/60 px-5 pb-4 pt-5">
        <div
          className="pointer-events-none absolute -right-12 -top-16 size-40 rounded-full bg-grape-soft/70 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-faint">
              {WEEKDAY_LONG[date.getDay()]}
            </p>
            <div className="mt-1 flex items-end gap-2.5">
              <span className="font-display text-[52px] leading-[0.85] tracking-[-0.02em] text-ink">
                {date.getDate()}
              </span>
              <div className="pb-0.5">
                <p className="text-sm font-bold capitalize leading-tight text-ink">
                  {MONTH_NAMES[date.getMonth()]}
                </p>
                <p className="text-[10px] font-medium text-ink-faint">{date.getFullYear()}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isToday ? (
              <span className="rounded-full bg-grape-soft px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-grape">
                Hoy
              </span>
            ) : null}
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="grid size-8 place-items-center rounded-lg border border-line bg-white/70 text-ink-soft transition hover:bg-white hover:text-ink"
                aria-label="Cerrar detalle del día"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isAvailable}
          onClick={handleToggleAvailability}
          disabled={availabilityBusy}
          className={cn(
            'group mt-4 flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all',
            isAvailable
              ? 'border-mint/30 bg-mint-soft/70'
              : 'border-line bg-white/60 hover:border-mint/30 hover:bg-mint-soft/30',
            availabilityBusy && 'opacity-70',
          )}
        >
          <span
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-xl transition',
              isAvailable ? 'bg-mint text-white' : 'bg-canvas text-ink-faint group-hover:text-mint',
            )}
          >
            {isAvailable ? <Check className="size-4" strokeWidth={3} /> : <CalendarCheck className="size-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-bold leading-tight text-ink">
              {isAvailable ? 'Estás disponible' : '¿Te sumás este día?'}
            </span>
            <span className="mt-0.5 block text-[10px] leading-tight text-ink-soft">
              {isAvailable ? 'Tocá para desmarcarlo.' : 'Marcá tu disponibilidad para el grupo.'}
            </span>
          </span>
          <span
            className={cn(
              'relative h-6 w-10 shrink-0 rounded-full transition-colors',
              isAvailable ? 'bg-mint' : 'bg-line',
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
                isAvailable ? 'left-[18px]' : 'left-0.5',
              )}
            />
          </span>
        </button>
      </header>

      {isAvailable ? (
        <section className="border-b border-line/60 bg-gradient-to-b from-mint-soft/40 to-transparent px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              ¿En qué franja?
            </p>
            <span className="text-[10px] font-semibold text-ink-faint">
              {lunch && dinner ? 'Todo el día' : lunch ? 'Mediodía' : 'Noche'}
            </span>
          </div>

          <div className="mt-2 flex gap-2" role="group" aria-label="Franjas disponibles">
            <button
              type="button"
              onClick={() => handleSlotToggle('lunch')}
              aria-pressed={lunch}
              disabled={lunch && !dinner}
              title={
                lunch && !dinner
                  ? 'Dejá al menos una franja. Para desmarcar el día usá el interruptor de arriba.'
                  : undefined
              }
              className={cn(
                'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-bold transition',
                lunch
                  ? 'border-sun/50 bg-sun-soft text-[#8a5a05]'
                  : 'border-line bg-white/70 text-ink-soft hover:border-sun/40 hover:text-[#8a5a05]',
                lunch && !dinner && 'cursor-not-allowed opacity-90',
              )}
            >
              <Sun className="size-3.5" />
              Mediodía
            </button>
            <button
              type="button"
              onClick={() => handleSlotToggle('dinner')}
              aria-pressed={dinner}
              disabled={dinner && !lunch}
              title={
                dinner && !lunch
                  ? 'Dejá al menos una franja. Para desmarcar el día usá el interruptor de arriba.'
                  : undefined
              }
              className={cn(
                'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-bold transition',
                dinner
                  ? 'border-grape/30 bg-grape-soft text-grape'
                  : 'border-line bg-white/70 text-ink-soft hover:border-grape/30 hover:text-grape',
                dinner && !lunch && 'cursor-not-allowed opacity-90',
              )}
            >
              <Moon className="size-3.5" />
              Noche
            </button>
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`availability-note-${dateISO}`}
                className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-faint"
              >
                Comentario
              </label>
              <span
                className={cn(
                  'text-[9px] font-semibold tabular-nums',
                  noteDraft.length >= 90 ? 'text-coral' : 'text-ink-faint',
                )}
              >
                {noteDraft.length}/100
              </span>
            </div>
            <input
              id={`availability-note-${dateISO}`}
              type="text"
              value={noteDraft}
              maxLength={100}
              onChange={(event) => setNoteDraft(event.target.value.slice(0, 100))}
              onBlur={handleNoteBlur}
              placeholder="Ej: llego 21:30, salgo del trabajo a las 18"
              className="mt-1.5 w-full rounded-xl border border-line bg-white/85 px-3 py-2 text-[12px] font-medium text-ink transition placeholder:text-ink-faint/70 focus:border-mint/50 focus:outline-none focus:ring-2 focus:ring-mint/20"
            />
            <div className="mt-1 flex h-3 items-center gap-1 text-[9px] font-semibold">
              {noteStatus === 'saving' ? <span className="text-ink-faint">Guardando…</span> : null}
              {noteStatus === 'saved' ? (
                <span className="flex items-center gap-1 text-mint">
                  <Check className="size-2.5" strokeWidth={3} /> Guardado
                </span>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <div className="divide-y divide-line/60">
        <section className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              Eventos
              <span className="grid min-w-5 place-items-center rounded-full bg-canvas px-1.5 py-0.5 text-[9px] font-bold text-ink-faint">
                {events.length}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => onCreateEvent(dateISO)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-grape transition hover:bg-grape-soft"
            >
              <Plus className="size-3" strokeWidth={3} /> Agregar
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {loading ? (
              <>
                <Skeleton className="h-24 rounded-2xl" />
                <Skeleton className="h-20 rounded-2xl" />
              </>
            ) : events.length === 0 ? (
              <div
                className={cn(
                  'rounded-2xl border px-4 py-6 text-center',
                  suggestion
                    ? 'border-sun/40 bg-gradient-to-b from-sun-soft/70 to-white/50'
                    : 'border-dashed border-line bg-white/40',
                )}
              >
                <span
                  className={cn(
                    'mx-auto grid size-10 place-items-center rounded-full',
                    suggestion ? 'bg-sun text-[#8a5a05]' : 'bg-canvas text-ink-faint',
                  )}
                >
                  {suggestion ? <Sparkles className="size-[18px]" /> : <Coffee className="size-[18px]" />}
                </span>
                <p className="mt-2 text-[12px] font-semibold text-ink">
                  {suggestion ? 'Buen día para armar algo' : 'Nada agendado por acá'}
                </p>
                <p className="mt-0.5 text-[10px] text-ink-faint">
                  {suggestion
                    ? `${availableRows.length} de ${profiles.length} están libres y todavía no hay plan.`
                    : 'El día está libre. ¿Lo convertimos en plan?'}
                </p>
                <Button
                  size="sm"
                  variant={suggestion ? 'accent' : 'soft'}
                  className="mt-3"
                  onClick={() => onCreateEvent(dateISO)}
                >
                  <Sparkles className="size-3.5" /> Crear evento
                </Button>
              </div>
            ) : (
              events.map((event) => {
                const attendeeProfiles = (attendeesByEvent.get(event.id) ?? [])
                  .map((row) => profileById.get(row.user_id))
                  .filter(Boolean)
                  .sort((a, b) => a.username.localeCompare(b.username, 'es'))

                return (
                  <EventCard
                    key={event.id}
                    event={event}
                    creator={profileById.get(event.user_id)}
                    isMine={event.user_id === me?.id}
                    attendeeProfiles={attendeeProfiles}
                    isAttending={myAttendanceSet.has(event.id)}
                    onToggleAttendance={toggleAttendance}
                    onEdit={onEditEvent}
                    onDelete={handleDelete}
                  />
                )
              })
            )}
          </div>
        </section>

        <section className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              Disponibles
              <span className="grid min-w-5 place-items-center rounded-full bg-mint-soft px-1.5 py-0.5 text-[9px] font-bold text-[#0b7357]">
                {availableIds.size}/{profiles.length}
              </span>
            </h3>
            <CalendarDays className="size-3.5 text-ink-faint" />
          </div>

          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/70">
            <div
              className="h-full rounded-full bg-mint transition-all duration-500"
              style={{
                width: profiles.length ? `${(availableIds.size / profiles.length) * 100}%` : '0%',
              }}
            />
          </div>

          <div className="mt-2.5 space-y-0.5">
            {loading ? (
              <Skeleton className="h-10 rounded-xl" />
            ) : profiles.length === 0 ? (
              <p className="py-2 text-[11px] text-ink-faint">Todavía no hay integrantes.</p>
            ) : (
              sortedProfiles.map((profile) => {
                const row = availableRows.find((item) => item.user_id === profile.id)
                const available = Boolean(row)
                return (
                  <div
                    key={profile.id}
                    className={cn(
                      'rounded-xl px-2 py-1.5 transition',
                      available ? 'bg-mint-soft/40' : 'opacity-50',
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar name={profile.username} color={profile.color} size={24} />
                      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
                        {profile.username}
                        {profile.id === me?.id ? (
                          <span className="ml-1 text-[9px] font-medium text-ink-faint">vos</span>
                        ) : null}
                      </span>
                      {available ? (
                        <span
                          className="flex shrink-0 items-center gap-1 rounded-full bg-white/80 px-1.5 py-0.5"
                          title={availabilitySlotLabel(row)}
                        >
                          {row.available_lunch ? (
                            <Sun className="size-3 text-[#b07d10]" aria-hidden="true" />
                          ) : null}
                          {row.available_dinner ? (
                            <Moon className="size-3 text-grape" aria-hidden="true" />
                          ) : null}
                          <span className="sr-only">{availabilitySlotLabel(row)}</span>
                        </span>
                      ) : (
                        <span className="text-[9px] font-medium text-ink-faint">sin marcar</span>
                      )}
                    </div>
                    {available && row.note ? (
                      <p className="mt-1 pl-[34px] text-[10px] font-medium leading-snug text-ink-soft">
                        {row.note}
                      </p>
                    ) : null}
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
