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

export const PLAN_SUGGESTION_MIN_PEOPLE = 2
export const PLAN_SUGGESTION_SHARE = 0.6

/**
 * ¿Vale la pena proponer un plan ese día?
 * Hace falta que no haya eventos, que haya grupo suficiente y que al menos el
 * 60% (con un mínimo de 2) esté disponible.
 */
export function isPlanSuggestion({ availableCount, totalPeople, eventsCount }) {
  if (eventsCount > 0) return false
  if (!totalPeople || totalPeople < 2) return false
  if (!availableCount || availableCount < PLAN_SUGGESTION_MIN_PEOPLE) return false

  const required = Math.max(
    PLAN_SUGGESTION_MIN_PEOPLE,
    Math.ceil(totalPeople * PLAN_SUGGESTION_SHARE),
  )
  return availableCount >= required
}

/**
 * Recorre el mes y devuelve los días (desde `fromISO`) que ameritan un plan.
 * Se usa para el aviso del dashboard, así todos ven la misma sugerencia.
 */
export function collectPlanSuggestionDays({
  year,
  month,
  fromISO,
  totalPeople,
  eventsByDate,
  availabilitiesByDate,
}) {
  if (!totalPeople || totalPeople < PLAN_SUGGESTION_MIN_PEOPLE) return []

  const lastDay = new Date(year, month + 1, 0).getDate()
  const suggestions = []

  for (let day = 1; day <= lastDay; day += 1) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    if (fromISO && iso < fromISO) continue

    const availableCount = (availabilitiesByDate.get(iso) ?? []).length
    const eventsCount = (eventsByDate.get(iso) ?? []).length
    if (isPlanSuggestion({ availableCount, totalPeople, eventsCount })) {
      suggestions.push({ iso, availableCount })
    }
  }

  return suggestions
}
