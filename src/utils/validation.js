export const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$/
export const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72
export const TITLE_MAX_LENGTH = 120
export const DESCRIPTION_MAX_LENGTH = 2000
export const LOCATION_MAX_LENGTH = 160
export const AVAILABILITY_NOTE_MAX_LENGTH = 100

export function normalizeUsername(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
}

export function normalizeInviteCode(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
}

export function validateUsername(value) {
  const username = normalizeUsername(value)
  if (!username) return 'Elegí un nombre de usuario.'
  if (username.length < 3) return 'El nombre de usuario necesita al menos 3 caracteres.'
  if (username.length > 24) return 'El nombre de usuario no puede superar los 24 caracteres.'
  if (!USERNAME_PATTERN.test(username)) {
    return 'Usá letras, números, punto, guion o guion bajo. Tiene que empezar con letra o número.'
  }
  return null
}

export function validatePassword(value, { requireStrong = false } = {}) {
  const password = String(value ?? '')
  if (!password) return 'Ingresá una contraseña.'
  if (password.length < PASSWORD_MIN_LENGTH) return `La contraseña necesita al menos ${PASSWORD_MIN_LENGTH} caracteres.`
  if (password.length > PASSWORD_MAX_LENGTH) return `La contraseña no puede superar los ${PASSWORD_MAX_LENGTH} caracteres.`
  if (requireStrong && !/[A-Za-z]/.test(password)) return 'Incluí al menos una letra en la contraseña.'
  return null
}

export function validateInviteCode(value) {
  const code = normalizeInviteCode(value)
  if (!code) return 'Ingresá el código de invitación.'
  if (code.length < 6) return 'El código es demasiado corto.'
  if (code.length > 64) return 'El código es demasiado largo.'
  return null
}

export function validateColor(value) {
  return COLOR_PATTERN.test(String(value ?? '')) ? null : 'Elegí un color válido.'
}

export function validateEventForm(form) {
  const errors = {}
  const title = String(form.title ?? '').trim()
  const location = String(form.location ?? '').trim()
  const description = String(form.description ?? '').trim()
  const eventDate = String(form.event_date ?? '')
  const startTime = String(form.start_time ?? '')
  const endTime = String(form.end_time ?? '')

  if (!title) errors.title = 'Poné un título.'
  else if (title.length > TITLE_MAX_LENGTH) errors.title = `Máximo ${TITLE_MAX_LENGTH} caracteres.`

  if (!eventDate) errors.event_date = 'Elegí una fecha.'

  if (!startTime) errors.start_time = 'Indicá la hora de inicio.'

  if (endTime && startTime && endTime <= startTime) {
    errors.end_time = 'La hora de fin tiene que ser posterior al inicio.'
  }

  if (!location) errors.location = 'Indicá el lugar.'
  else if (location.length > LOCATION_MAX_LENGTH) errors.location = `Máximo ${LOCATION_MAX_LENGTH} caracteres.`

  if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`
  }

  return errors
}

export function normalizeAvailabilityNote(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function validateAvailabilityNote(value) {
  const note = normalizeAvailabilityNote(value)
  if (note.length > AVAILABILITY_NOTE_MAX_LENGTH) {
    return `El comentario no puede superar los ${AVAILABILITY_NOTE_MAX_LENGTH} caracteres.`
  }
  return null
}

export function validateEventPayload(payload) {
  const errors = validateEventForm(payload)
  return {
    errors,
    valid: Object.keys(errors).length === 0,
    payload: {
      title: String(payload.title ?? '').trim(),
      description: String(payload.description ?? '').trim() || null,
      event_date: payload.event_date,
      start_time: payload.start_time,
      end_time: payload.end_time || null,
      location: String(payload.location ?? '').trim(),
    },
  }
}
