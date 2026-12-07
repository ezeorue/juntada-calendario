import { useState } from 'react'
import { AlignLeft, CalendarDays, Clock, Lock, MapPin } from 'lucide-react'
import { useCalendar } from '../../contexts/CalendarContext'
import { useToast } from '../../contexts/ToastContext'
import { readableError } from '../../services/errors'
import {
  DESCRIPTION_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateEventPayload,
} from '../../utils/validation'
import { normalizeTime, pad, todayISO } from '../../utils/date'
import { Field, TextInput } from '../ui/Field'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Alert'

function defaultStartTime(dateISO) {
  if (dateISO !== todayISO()) return '19:00'
  const nextHour = new Date(Date.now() + 60 * 60 * 1000)
  return `${pad(Math.min(nextHour.getHours(), 23))}:00`
}

function buildInitialForm(event, initialDate) {
  return {
    title: event?.title ?? '',
    description: event?.description ?? '',
    event_date: event?.event_date ?? initialDate,
    start_time: normalizeTime(event?.start_time) || defaultStartTime(initialDate),
    end_time: normalizeTime(event?.end_time) || '',
    location: event?.location ?? '',
  }
}

export function EventForm({ event, initialDate, onClose, onSaved }) {
  const { createEvent, updateEvent } = useCalendar()
  const toast = useToast()
  const isEditing = Boolean(event)
  const [form, setForm] = useState(() => buildInitialForm(event, initialDate))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const update = (field) => (changeEvent) => {
    const value = changeEvent.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSubmitError(null)
  }

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault()
    if (saving) return

    const validation = validateEventPayload(form)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }

    setSaving(true)
    setSubmitError(null)
    try {
      if (isEditing) {
        await updateEvent(event.id, validation.payload)
        toast.success('Evento actualizado.')
      } else {
        await createEvent(validation.payload)
        toast.success('Evento creado.', { description: 'Ya lo ve todo el grupo.' })
      }
      onSaved?.(validation.payload.event_date)
      onClose()
    } catch (cause) {
      setSubmitError(readableError(cause, 'No pudimos guardar el evento.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {submitError ? <Alert tone="error">{submitError}</Alert> : null}

      <Field
        label="Título"
        htmlFor="event-title"
        required
        error={errors.title}
      >
        <TextInput
          id="event-title"
          value={form.title}
          onChange={update('title')}
          placeholder="Cena en lo de Sofi"
          maxLength={TITLE_MAX_LENGTH}
          invalid={Boolean(errors.title)}
          data-autofocus
        />
      </Field>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field
          label="Fecha"
          htmlFor="event-date"
          icon={CalendarDays}
          required
          error={errors.event_date}
          className="col-span-2 sm:col-span-1"
        >
          <TextInput
            id="event-date"
            type="date"
            value={form.event_date}
            onChange={update('event_date')}
            invalid={Boolean(errors.event_date)}
          />
        </Field>
        <Field
          label="Inicio"
          htmlFor="event-start"
          icon={Clock}
          required
          error={errors.start_time}
        >
          <TextInput
            id="event-start"
            type="time"
            value={form.start_time}
            onChange={update('start_time')}
            invalid={Boolean(errors.start_time)}
          />
        </Field>
        <Field
          label="Fin"
          htmlFor="event-end"
          icon={Clock}
          error={errors.end_time}
          hint="Opcional"
        >
          <TextInput
            id="event-end"
            type="time"
            value={form.end_time}
            onChange={update('end_time')}
            invalid={Boolean(errors.end_time)}
          />
        </Field>
      </div>

      <Field
        label="Lugar"
        htmlFor="event-location"
        icon={MapPin}
        required
        error={errors.location}
      >
        <TextInput
          id="event-location"
          value={form.location}
          onChange={update('location')}
          placeholder="Casa de Sofi, Palermo…"
          maxLength={LOCATION_MAX_LENGTH}
          invalid={Boolean(errors.location)}
        />
      </Field>

      <Field label="Descripción" htmlFor="event-description" icon={AlignLeft} error={errors.description}>
        <textarea
          id="event-description"
          value={form.description}
          onChange={update('description')}
          placeholder="¿Qué llevamos? ¿A qué hora nos encontramos?"
          rows={3}
          maxLength={DESCRIPTION_MAX_LENGTH}
          className={`field-input min-h-[92px] resize-none ${
            errors.description ? 'field-input-error' : ''
          }`}
        />
        <div className="mt-1 flex justify-end">
          <span className="text-[10px] font-medium tabular-nums text-ink-faint">
            {form.description.length}/{DESCRIPTION_MAX_LENGTH}
          </span>
        </div>
      </Field>

      <div className="flex flex-col-reverse gap-3 border-t border-line/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-[10px] leading-relaxed text-ink-faint">
          <Lock className="size-3 shrink-0" />
          {isEditing
            ? 'Solo vos podés editar o eliminar este evento.'
            : 'El evento queda a tu nombre y lo ve todo el grupo.'}
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="accent" loading={saving}>
            {isEditing ? 'Guardar cambios' : 'Crear evento'}
          </Button>
        </div>
      </div>
    </form>
  )
}
