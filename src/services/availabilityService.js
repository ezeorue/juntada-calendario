import { requireSupabase } from './supabaseClient'
import { AppError, readableError } from './errors'

const AVAILABILITY_FIELDS =
  'id, user_id, available_date, available_lunch, available_dinner, note, created_at'

export async function listAvailabilities() {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('availabilities')
    .select(AVAILABILITY_FIELDS)
    .order('available_date', { ascending: true })

  if (error) throw new AppError(readableError(error, 'No pudimos cargar las disponibilidades.'), { cause: error })
  return data ?? []
}

/**
 * Crea o actualiza la fila de una persona para una fecha.
 * La restricción única (user_id, available_date) hace que el upsert sea seguro.
 */
export async function upsertAvailability(userId, availableDate, { lunch, dinner, note }) {
  const supabase = requireSupabase()
  const payload = {
    user_id: userId,
    available_date: availableDate,
    available_lunch: Boolean(lunch),
    available_dinner: Boolean(dinner),
    note: note ? String(note).trim() || null : null,
  }

  const { data, error } = await supabase
    .from('availabilities')
    .upsert(payload, { onConflict: 'user_id,available_date' })
    .select(AVAILABILITY_FIELDS)
    .single()

  if (error) {
    throw new AppError(readableError(error, 'No pudimos guardar tu disponibilidad.'), { cause: error })
  }

  return data
}

export async function deleteAvailability(availabilityId) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('availabilities').delete().eq('id', availabilityId)
  if (error) throw new AppError(readableError(error, 'No pudimos desmarcar tu disponibilidad.'), { cause: error })
}
