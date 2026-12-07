export class AppError extends Error {
  constructor(message, { code, cause } = {}) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.cause = cause
  }
}

const POSTGRES_MESSAGES = {
  '23505': 'Ese registro ya existe. Probá de nuevo.',
  '23503': 'El registro está vinculado a datos que ya no existen.',
  '23514': 'Alguno de los datos no cumple las reglas permitidas.',
  '42501': 'No tenés permisos para hacer esa acción.',
  '22023': 'Alguno de los datos no es válido.',
  PGRST116: 'No encontramos el registro solicitado.',
  PGRST301: 'Tu sesión expiró. Volvé a ingresar.',
}

export function readableError(error, fallback = 'Algo salió mal. Probá de nuevo.') {
  if (!error) return fallback

  const message = String(error.message || '')
  const code = error.code || error.status

  if (POSTGRES_MESSAGES[code]) return POSTGRES_MESSAGES[code]

  if (!navigator.onLine) return 'Parece que no tenés conexión a internet.'

  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) {
    return 'No pudimos conectar con el servidor. Revisá tu conexión.'
  }

  if (/jwt|session|token/i.test(message) && /expired|invalid/i.test(message)) {
    return 'Tu sesión expiró. Volvé a ingresar.'
  }

  if (/row-level security|permission denied/i.test(message)) {
    return 'No tenés permisos para hacer esa acción.'
  }

  return message || fallback
}

export async function readFunctionError(error) {
  try {
    const response = error?.context
    if (response && typeof response.json === 'function') {
      const body = await response.json()
      if (body?.error) return String(body.error)
    }
  } catch {
    // El cuerpo no era JSON; usamos el mensaje genérico.
  }
  return null
}
