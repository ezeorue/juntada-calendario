import { useState } from 'react'
import { Clock, MapPin, Pencil, Trash2 } from 'lucide-react'
import { formatTimeRange } from '../../utils/date'
import { cn } from '../../utils/cn'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'

export function EventCard({
  event,
  creator,
  isMine,
  attendeeProfiles = [],
  isAttending = false,
  onToggleAttendance,
  onEdit,
  onDelete,
}) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [attendanceBusy, setAttendanceBusy] = useState(false)
  const color = creator?.color ?? '#7C5CFF'
  const attendeeNames = attendeeProfiles.map((profile) => profile.username)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await onDelete(event)
    } catch {
      // El panel ya mostró el error; dejamos la confirmación abierta.
    } finally {
      setDeleting(false)
    }
  }

  const handleAttendance = async () => {
    if (attendanceBusy || !onToggleAttendance) return
    setAttendanceBusy(true)
    try {
      await onToggleAttendance(event.id)
    } catch {
      // El provider ya muestra el error.
    } finally {
      setAttendanceBusy(false)
    }
  }

  return (
    <article className="relative overflow-hidden rounded-2xl border border-line/80 bg-white/80 p-3.5 shadow-chip transition duration-200 hover:-translate-y-0.5 hover:border-line hover:shadow-soft">
      <span
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="break-words text-sm font-bold leading-snug text-ink">{event.title}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3 text-ink-faint" />
              {formatTimeRange(event.start_time, event.end_time)}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0 text-ink-faint" />
              <span className="truncate">{event.location}</span>
            </span>
          </div>
        </div>

        {isMine ? (
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="grid size-7 place-items-center rounded-lg text-ink-faint transition hover:bg-grape-soft hover:text-grape"
              aria-label={`Editar ${event.title}`}
            >
              <Pencil className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="grid size-7 place-items-center rounded-lg text-ink-faint transition hover:bg-coral-soft hover:text-coral"
              aria-label={`Eliminar ${event.title}`}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ) : null}
      </div>

      {event.description ? (
        <p className="mt-2 whitespace-pre-line text-[12px] leading-relaxed text-ink-soft line-clamp-3">
          {event.description}
        </p>
      ) : null}

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line/60 pt-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Avatar name={creator?.username} color={color} size={18} />
          <p className="truncate text-[10px] text-ink-faint">
            <span className="font-semibold text-ink-soft">{creator?.username ?? 'Alguien'}</span>{' '}
            {isMine ? 'lo agendaste vos' : 'lo agendó'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isAttending}
          aria-label={`Asisto a ${event.title}`}
          onClick={handleAttendance}
          disabled={attendanceBusy}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold transition',
            isAttending
              ? 'border-mint/40 bg-mint-soft text-[#0b7357]'
              : 'border-line bg-white/70 text-ink-soft hover:border-mint/30 hover:text-[#0b7357]',
            attendanceBusy && 'opacity-70',
          )}
        >
          {isAttending ? 'Asisto' : '¿Asistís?'}
          <span
            className={cn(
              'relative h-3.5 w-6 rounded-full transition-colors',
              isAttending ? 'bg-mint' : 'bg-line',
            )}
            aria-hidden="true"
          >
            <span
              className={cn(
                'absolute top-0.5 size-2.5 rounded-full bg-white shadow-sm transition-all',
                isAttending ? 'left-3' : 'left-0.5',
              )}
            />
          </span>
        </button>
      </div>

      {attendeeProfiles.length > 0 ? (
        <div className="mt-2 flex items-center gap-2" aria-live="polite">
          <div className="flex -space-x-1.5">
            {attendeeProfiles.slice(0, 4).map((profile) => (
              <Avatar
                key={profile.id}
                name={profile.username}
                color={profile.color}
                size={18}
                className="ring-2 ring-white"
              />
            ))}
            {attendeeProfiles.length > 4 ? (
              <span className="grid size-[18px] place-items-center rounded-full bg-canvas text-[8px] font-bold text-ink-soft ring-2 ring-white">
                +{attendeeProfiles.length - 4}
              </span>
            ) : null}
          </div>
          <p className="text-[10px] font-medium text-ink-soft" title={attendeeNames.join(', ')}>
            {attendeeProfiles.length === 1
              ? `${attendeeProfiles[0].username} asiste`
              : `${attendeeProfiles.length} asisten`}
          </p>
        </div>
      ) : null}

      {confirming ? (
        <div className="mt-2.5 rounded-xl border border-coral/20 bg-coral-soft/60 p-2.5">
          <p className="text-[11px] font-semibold text-[#a33249]">
            ¿Eliminar “{event.title}”?
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <Button
              size="sm"
              variant="danger"
              loading={deleting}
              onClick={handleDelete}
              className="h-8 text-[11px]"
            >
              Sí, eliminar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={deleting}
              onClick={() => setConfirming(false)}
              className="h-8 text-[11px]"
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  )
}
