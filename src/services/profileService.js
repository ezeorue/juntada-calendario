import { requireSupabase } from './supabaseClient'
import { AppError, readableError } from './errors'
import { normalizeUsername } from '../utils/validation'

const PROFILE_FIELDS = 'id, username, color, created_at'

export async function isUsernameAvailable(username) {
  const supabase = requireSupabase()
  const clean = normalizeUsername(username)
  if (!clean) return false

  const { data, error } = await supabase.rpc('is_username_available', { p_username: clean })
  if (error) return true // Si la verificación falla, el signup y el trigger de la DB siguen protegiendo la unicidad.
  return Boolean(data)
}

export async function fetchProfile(userId) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .eq('id', userId)
    .maybeSingle()

  if (error) throw new AppError(readableError(error, 'No pudimos cargar tu perfil.'), { cause: error })
  return data
}

export async function fetchProfileWithRetry(userId, attempts = 4) {
  let lastError = null
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const profile = await fetchProfile(userId)
    if (profile) return profile
    lastError = new AppError('Tu perfil todavía no está disponible.', { code: 'profile_missing' })
    await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)))
  }
  throw lastError
}

export async function listProfiles() {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .order('created_at', { ascending: true })

  if (error) throw new AppError(readableError(error, 'No pudimos cargar los integrantes.'), { cause: error })
  return data ?? []
}

export async function updateProfileColor(userId, color) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .update({ color })
    .eq('id', userId)
    .select(PROFILE_FIELDS)
    .single()

  if (error) throw new AppError(readableError(error, 'No pudimos guardar tu color.'), { cause: error })
  return data
}
