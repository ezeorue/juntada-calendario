import { createClient } from '@supabase/supabase-js'
import { normalizeAuthDomain } from '../utils/authIdentifier'

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabaseKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

export const isSupabaseConfigured =
  Boolean(supabaseUrl && supabaseKey) && /^https?:\/\//i.test(supabaseUrl)

export const AUTH_EMAIL_DOMAIN = normalizeAuthDomain(
  import.meta.env.VITE_AUTH_EMAIL_DOMAIN || 'juntada.invalid',
)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'juntada.auth',
      },
      realtime: {
        params: { eventsPerSecond: 8 },
      },
    })
  : null

export function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase no está configurado en las variables de entorno.')
  }
  return supabase
}
