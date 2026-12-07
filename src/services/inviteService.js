import { requireSupabase } from './supabaseClient'
import { readFunctionError } from './errors'

/**
 * Llama a la Edge Function `invite`. El código NUNCA se compara en el cliente.
 */
async function invokeInvite(body) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.functions.invoke('invite', { body })

  if (error) {
    let serverBody = null
    try {
      if (error.context && typeof error.context.json === 'function') {
        serverBody = await error.context.json()
      }
    } catch {
      // El cuerpo no era JSON; seguimos con el mensaje genérico.
    }
    const serverMessage = serverBody?.error || (await readFunctionError(error))
    const failure = new Error(serverMessage || 'No pudimos contactar al servicio de invitaciones.')
    failure.status = error.context?.status ?? serverBody?.status
    failure.code = serverBody?.code
    throw failure
  }

  if (data?.error) {
    const failure = new Error(data.error)
    failure.status = data.status
    failure.code = data.code
    throw failure
  }

  return data
}

export async function fetchInviteStatus() {
  return invokeInvite({ action: 'status' })
}

/**
 * Devuelve { valid, token }. El token prueba ante el servidor que el código se
 * verificó y es lo único que el navegador guarda (nunca el código).
 */
export async function verifyInviteCode(code) {
  const data = await invokeInvite({ action: 'verify', code })
  return { valid: Boolean(data?.valid), token: data?.token ?? null }
}

/**
 * Crea la cuenta del lado del servidor con service_role, validando la
 * invitación. Requiere que el registro público esté desactivado en Supabase.
 */
export async function registerInvite({ username, password, color, token, code }) {
  return invokeInvite({
    action: 'register',
    username,
    password,
    color,
    token: token ?? undefined,
    code: code ?? undefined,
  })
}
