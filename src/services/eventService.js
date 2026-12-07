import { requireSupabase } from './supabaseClient'
import { AppError, readableError } from './errors'

const EVENT_FIELDS =
  'id, title, description, event_date, start_time, end_time, location, user_id, created_at'

export async function listEvents() {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_FIELDS)
    .order('event_date', { ascending: true })
    .order('start_time', { ascending: true })

  if (error) throw new AppError(readableError(error, 'No pudimos cargar los eventos.'), { cause: error })
  return data ?? []
}

export async function createEvent(userId, payload) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('events')
    .insert({ ...payload, user_id: userId })
    .select(EVENT_FIELDS)
    .single()

  if (error) throw new AppError(readableError(error, 'No pudimos crear el evento.'), { cause: error })
  return data
}

export async function updateEvent(eventId, payload) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('events')
    .update(payload)
    .eq('id', eventId)
    .select(EVENT_FIELDS)
    .single()

  if (error) throw new AppError(readableError(error, 'No pudimos actualizar el evento.'), { cause: error })
  return data
}

export async function deleteEvent(eventId) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('events').delete().eq('id', eventId)
  if (error) throw new AppError(readableError(error, 'No pudimos eliminar el evento.'), { cause: error })
}
