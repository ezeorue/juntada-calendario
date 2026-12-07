export const AVAILABILITY_SLOTS = ['lunch', 'dinner']

export const AVAILABILITY_SLOT_LABELS = {
  lunch: 'mediodía',
  dinner: 'noche',
}

export function hasLunch(row) {
  return Boolean(row?.available_lunch)
}

export function hasDinner(row) {
  return Boolean(row?.available_dinner)
}

/**
 * Describe las franjas de una fila de disponibilidad.
 * Devuelve "mediodía", "noche", "mediodía y noche" o "sin franja".
 */
export function availabilitySlotLabel(row) {
  const lunch = hasLunch(row)
  const dinner = hasDinner(row)
  if (lunch && dinner) return 'mediodía y noche'
  if (lunch) return 'mediodía'
  if (dinner) return 'noche'
  return 'sin franja'
}

/**
 * Resumen para tooltips: "eze (mediodía y noche), nacho (noche)".
 */
export function availabilitySummary(rows, profileById) {
  return rows
    .map((row) => {
      const profile = profileById?.get(row.user_id)
      return profile ? `${profile.username} (${availabilitySlotLabel(row)})` : null
    })
    .filter(Boolean)
    .join(', ')
}
