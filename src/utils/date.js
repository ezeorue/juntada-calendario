export const MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

export const WEEKDAY_LONG = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
]

export const WEEKDAY_ORDER = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

export const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export function pad(value) {
  return String(value).padStart(2, '0')
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseISODate(iso) {
  const [year, month, day] = String(iso).split('-').map(Number)
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

export function isValidISODate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return false
  const date = parseISODate(iso)
  return !Number.isNaN(date.getTime()) && toISODate(date) === iso
}

export function todayISO() {
  return toISODate(new Date())
}

/**
 * Devuelve una matriz de 42 días (6 semanas) que empieza el lunes.
 */
export function buildMonthDays(year, month) {
  const firstOfMonth = new Date(year, month, 1)
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7
  const cursor = new Date(year, month, 1 - mondayOffset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + index)
    return {
      date,
      iso: toISODate(date),
      day: date.getDate(),
      inMonth: date.getMonth() === month && date.getFullYear() === year,
      weekday: (date.getDay() + 6) % 7,
    }
  })
}

export function addMonths(year, month, delta) {
  const date = new Date(year, month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function monthLabel(year, month) {
  return `${MONTH_NAMES[month]} ${year}`
}

export function capitalize(value) {
  if (!value) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function longDateLabel(iso) {
  const date = parseISODate(iso)
  return `${WEEKDAY_LONG[date.getDay()]} ${date.getDate()} de ${MONTH_NAMES[date.getMonth()]}`
}

export function fullDateLabel(iso) {
  const date = parseISODate(iso)
  return `${WEEKDAY_LONG[date.getDay()]} ${date.getDate()} de ${MONTH_NAMES[date.getMonth()]} de ${date.getFullYear()}`
}

export function shortDateLabel(iso) {
  const date = parseISODate(iso)
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()].slice(0, 3)}`
}

export function monthRange(year, month) {
  const start = toISODate(new Date(year, month, 1))
  const end = toISODate(new Date(year, month + 1, 0))
  return { start, end }
}

export function isSameMonth(iso, year, month) {
  const date = parseISODate(iso)
  return date.getMonth() === month && date.getFullYear() === year
}

/**
 * Normaliza "9:05", "09:05" o "09:05:00" a "09:05".
 */
export function normalizeTime(value) {
  if (!value) return ''
  const match = String(value).match(/^(\d{1,2}):(\d{2})/)
  if (!match) return ''
  return `${pad(Number(match[1]))}:${match[2]}`
}

export function formatTimeRange(start, end) {
  const startLabel = normalizeTime(start)
  const endLabel = normalizeTime(end)
  if (!startLabel) return ''
  return endLabel ? `${startLabel} – ${endLabel}` : startLabel
}

export function timeToMinutes(value) {
  const normalized = normalizeTime(value)
  if (!normalized) return NaN
  const [hours, minutes] = normalized.split(':').map(Number)
  return hours * 60 + minutes
}

export function compareEventsByTime(a, b) {
  const diff = timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
  if (diff !== 0) return diff
  return String(a.title).localeCompare(String(b.title), 'es')
}

export function groupEventsByDate(events) {
  const map = new Map()
  for (const event of events) {
    if (!map.has(event.event_date)) map.set(event.event_date, [])
    map.get(event.event_date).push(event)
  }
  for (const list of map.values()) list.sort(compareEventsByTime)
  return map
}

export function groupAvailabilitiesByDate(availabilities) {
  const map = new Map()
  for (const row of availabilities) {
    if (!map.has(row.available_date)) map.set(row.available_date, [])
    map.get(row.available_date).push(row)
  }
  return map
}

export function nextEvent(events, fromISO = todayISO()) {
  return (
    [...events]
      .filter((event) => event.event_date >= fromISO)
      .sort((a, b) => {
        if (a.event_date !== b.event_date) return a.event_date < b.event_date ? -1 : 1
        return compareEventsByTime(a, b)
      })[0] ?? null
  )
}

export function countByMonth(rows, dateField, year, month) {
  const { start, end } = monthRange(year, month)
  return rows.filter((row) => row[dateField] >= start && row[dateField] <= end).length
}

export function distinctDatesInMonth(rows, year, month) {
  const { start, end } = monthRange(year, month)
  return new Set(
    rows
      .map((row) => row.available_date)
      .filter((iso) => iso >= start && iso <= end),
  ).size
}

export function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 6) return 'Buenas noches'
  if (hour < 13) return 'Buen día'
  if (hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}
