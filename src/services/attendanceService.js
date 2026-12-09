import { requireSupabase } from './supabaseClient'
import { AppError, readableError } from './errors'

const ATTENDANCE_FIELDS = 'event_id, user_id, created_at'

export function attendanceKey(row) {
  return `${row.event_id}:${row.user_id}`
}

export async function listEventAttendees() {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('event_attendees')
    .select(ATTENDANCE_FIELDS)
    .order('created_at', { ascending: true })

  if (error) {
    throw new AppError(readableError(error, 'No pudimos cargar las asistencias.'), {
      cause: error,
    })
  }
  return data ?? []
}

export async function addEventAttendee(eventId, userId) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('event_attendees')
    .insert({ event_id: eventId, user_id: userId })
    .select(ATTENDANCE_FIELDS)
    .single()

  if (error) {
    // Si ya existía, el estado optimista ya era correcto.
    if (error.code === '23505') return { event_id: eventId, user_id: userId }
    throw new AppError(readableError(error, 'No pudimos confirmar tu asistencia.'), {
      cause: error,
    })
  }
  return data
}

export async function removeEventAttendee(eventId, userId) {
  const supabase = requireSupabase()
  const { error } = await supabase
    .from('event_attendees')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId)

  if (error) {
    throw new AppError(readableError(error, 'No pudimos cancelar tu asistencia.'), {
      cause: error,
    })
  }
}
