import { useState } from 'react'
import { Clock, MapPin, Pencil, Trash2 } from 'lucide-react'
import { formatTimeRange } from '../../utils/date'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'

export function EventCard({ event, creator, isMine, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const color = creator?.color ?? '#7C5CFF'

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

      <div className="mt-2.5 flex items-center gap-1.5 border-t border-line/60 pt-2">
        <Avatar name={creator?.username} color={color} size={18} />
        <p className="text-[10px] text-ink-faint">
          <span className="font-semibold text-ink-soft">{creator?.username ?? 'Alguien'}</span>{' '}
          {isMine ? 'lo agendaste vos' : 'lo agendó'}
        </p>
      </div>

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
