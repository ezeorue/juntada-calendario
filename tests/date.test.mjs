import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addMonths,
  buildMonthDays,
  countByMonth,
  formatTimeRange,
  groupEventsByDate,
  isValidISODate,
  monthRange,
  nextEvent,
  normalizeTime,
  parseISODate,
  toISODate,
} from '../src/utils/date.js'

test('toISODate y parseISODate conservan el día local', () => {
  const iso = '2026-12-07'
  const date = parseISODate(iso)
  assert.equal(date.getFullYear(), 2026)
  assert.equal(date.getMonth(), 11)
  assert.equal(date.getDate(), 7)
  assert.equal(toISODate(date), iso)
})

test('isValidISODate rechaza fechas imposibles', () => {
  assert.equal(isValidISODate('2026-02-29'), false)
  assert.equal(isValidISODate('2028-02-29'), true)
  assert.equal(isValidISODate('07/12/2026'), false)
})

test('buildMonthDays arranca el lunes y devuelve 6 semanas', () => {
  const days = buildMonthDays(2026, 11)
  assert.equal(days.length, 42)
  assert.equal(days[0].iso, '2026-11-30')
  assert.equal(days[0].weekday, 0)
  assert.equal(days[1].iso, '2026-12-01')
  assert.equal(days[31].iso, '2026-12-31')
  assert.equal(days[41].iso, '2027-01-10')
  assert.equal(days.filter((day) => day.inMonth).length, 31)
})

test('addMonths cruza de año en ambos sentidos', () => {
  assert.deepEqual(addMonths(2026, 11, 1), { year: 2027, month: 0 })
  assert.deepEqual(addMonths(2026, 0, -1), { year: 2025, month: 11 })
})

test('monthRange contempla años bisiestos', () => {
  assert.deepEqual(monthRange(2028, 1), { start: '2028-02-01', end: '2028-02-29' })
  assert.deepEqual(monthRange(2026, 11), { start: '2026-12-01', end: '2026-12-31' })
})

test('normalizeTime acepta horas de base de datos y de formularios', () => {
  assert.equal(normalizeTime('09:05:00'), '09:05')
  assert.equal(normalizeTime('9:05'), '09:05')
  assert.equal(normalizeTime('23:59'), '23:59')
  assert.equal(normalizeTime(''), '')
  assert.equal(normalizeTime('invalido'), '')
})

test('formatTimeRange muestra rango opcional', () => {
  assert.equal(formatTimeRange('19:00:00', '21:30:00'), '19:00 – 21:30')
  assert.equal(formatTimeRange('19:00:00', null), '19:00')
})

test('groupEventsByDate ordena por hora y nextEvent busca desde hoy', () => {
  const events = [
    { id: 'b', event_date: '2026-12-07', start_time: '21:00:00', title: 'Cena' },
    { id: 'a', event_date: '2026-12-07', start_time: '09:00:00', title: 'Café' },
    { id: 'c', event_date: '2026-12-20', start_time: '12:00:00', title: 'Asado' },
    { id: 'd', event_date: '2026-12-01', start_time: '12:00:00', title: 'Pasado' },
  ]
  const grouped = groupEventsByDate(events)
  assert.deepEqual(
    grouped.get('2026-12-07').map((event) => event.id),
    ['a', 'b'],
  )
  assert.equal(nextEvent(events, '2026-12-07').id, 'a')
  assert.equal(nextEvent(events, '2026-12-08').id, 'c')
})

test('countByMonth filtra por rango mensual', () => {
  const events = [
    { event_date: '2026-12-01' },
    { event_date: '2026-12-31' },
    { event_date: '2027-01-01' },
  ]
  assert.equal(countByMonth(events, 'event_date', 2026, 11), 2)
})
