import { requireSupabase, AUTH_EMAIL_DOMAIN } from './supabaseClient'
import { usernameToAuthEmail } from '../utils/authIdentifier'
import { normalizeUsername } from '../utils/validation'
import { registerInvite } from './inviteService'
import { AppError, readableError } from './errors'

function mapAuthError(error) {
  const message = String(error?.message ?? '')
  const code = String(error?.code ?? '')

  if (/invalid login credentials/i.test(message)) {
    return new AppError('Usuario o contraseña incorrectos.', { code: 'invalid_credentials', cause: error })
  }
  if (/user already registered|already registered|email.*exists/i.test(message)) {
    return new AppError('Ese nombre de usuario ya está en uso.', { code: 'username_taken', cause: error })
  }
  if (/username_taken|database error saving new user/i.test(message)) {
    return new AppError(
      'No pudimos crear la cuenta. Puede que el nombre de usuario ya esté en uso.',
      { code: 'username_taken', cause: error },
    )
  }
  if (code === 'email_address_invalid' || /email address .* is invalid/i.test(message)) {
    return new AppError(
      'Supabase rechazó el identificador técnico porque "Confirm email" está activado: el dominio interno de Auth no puede recibir correos. Desactivalo en Auth → Providers → Email y volvé a intentar.',
      { code: 'email_address_invalid', cause: error },
    )
  }
  if (/email not confirmed|confirm.*email/i.test(message)) {
    return new AppError(
      'La confirmación de email está activada en Supabase. El propietario debe desactivarla para este tipo de acceso.',
      { code: 'email_confirmation_enabled', cause: error },
    )
  }
  if (/password should be at least|weak password/i.test(message)) {
    return new AppError('La contraseña no cumple el mínimo de seguridad del servidor.', {
      code: 'weak_password',
      cause: error,
    })
  }
  if (/rate limit|too many requests|over_email_send_rate_limit/i.test(message) || code === 'over_request_rate_limit') {
    return new AppError('Demasiados intentos seguidos. Esperá unos minutos y volvé a probar.', {
      code: 'rate_limited',
      cause: error,
    })
  }
  if (/email signups are disabled|signups? (are |is )?disabled|signup is disabled/i.test(message)) {
    return new AppError(
      'El proveedor de Email está desactivado en Supabase. Activalo en Auth → Sign In / Providers → Email.',
      { code: 'email_provider_disabled', cause: error },
    )
  }

  return new AppError(readableError(error, 'No pudimos completar el acceso.'), { cause: error })
}

export async function signInWithUsername(username, password) {
  const supabase = requireSupabase()
  const email = await usernameToAuthEmail(normalizeUsername(username), AUTH_EMAIL_DOMAIN)
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw mapAuthError(error)
  if (!data.session) throw new AppError('No pudimos iniciar sesión. Probá de nuevo.')
  return data.session
}

export async function signUpWithUsername({ username, password, color, inviteToken }) {
  const cleanUsername = normalizeUsername(username)

  try {
    await registerInvite({
      username: cleanUsername,
      password,
      color,
      token: inviteToken,
    })
  } catch (cause) {
    if (cause?.code === 'username_taken') {
      throw new AppError('Ese nombre de usuario ya está en uso.', {
        code: 'username_taken',
        cause,
      })
    }
    if (cause?.code === 'invite_required') {
      throw new AppError(
        'Tu acceso venció. Volvé a ingresar el código de invitación.',
        { code: 'invite_required', cause },
      )
    }
    if (cause?.code === 'weak_password') {
      throw new AppError('La contraseña no cumple la política de seguridad del servidor.', {
        code: 'weak_password',
        cause,
      })
    }
    if (cause?.status === 404 || /acción desconocida/i.test(String(cause?.message))) {
      throw new AppError(
        'La función de invitaciones está desactualizada. El propietario debe volver a desplegarla.',
        { code: 'invite_function_outdated', cause },
      )
    }
    throw new AppError(
      readableError(cause, 'No pudimos crear tu cuenta. Probá de nuevo.'),
      { cause },
    )
  }

  // La cuenta ya existe: entramos con usuario y contraseña como cualquier login.
  return signInWithUsername(cleanUsername, password)
}

export async function signOut() {
  const supabase = requireSupabase()
  const { error } = await supabase.auth.signOut()
  if (error) throw new AppError(readableError(error, 'No pudimos cerrar sesión.'), { cause: error })
}

export async function getCurrentSession() {
  const supabase = requireSupabase()
  const { data, error } = await supabase.auth.getSession()
  if (error) throw new AppError(readableError(error), { cause: error })
  return data.session
}

export function onAuthChange(callback) {
  const supabase = requireSupabase()
  const { data } = supabase.auth.onAuthStateChange((event, session) => callback(event, session))
  return () => data.subscription.unsubscribe()
}
