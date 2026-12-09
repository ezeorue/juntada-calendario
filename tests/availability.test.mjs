import test from 'node:test'
import assert from 'node:assert/strict'
import {
  availabilitySlotLabel,
  availabilitySummary,
  collectPlanSuggestionDays,
  hasDinner,
  hasLunch,
  isPlanSuggestion,
} from '../src/utils/availability.js'

test('availabilitySlotLabel describe cada combinación de franjas', () => {
  assert.equal(availabilitySlotLabel({ available_lunch: true, available_dinner: true }), 'mediodía y noche')
  assert.equal(availabilitySlotLabel({ available_lunch: true, available_dinner: false }), 'mediodía')
  assert.equal(availabilitySlotLabel({ available_lunch: false, available_dinner: true }), 'noche')
  assert.equal(availabilitySlotLabel({ available_lunch: false, available_dinner: false }), 'sin franja')
  assert.equal(availabilitySlotLabel(null), 'sin franja')
})

test('hasLunch y hasDinner toleran filas incompletas', () => {
  assert.equal(hasLunch({}), false)
  assert.equal(hasDinner(undefined), false)
  assert.equal(hasLunch({ available_lunch: true }), true)
  assert.equal(hasDinner({ available_dinner: true }), true)
})

test('availabilitySummary omite perfiles desconocidos y ordena por fila', () => {
  const profiles = new Map([
    ['u1', { id: 'u1', username: 'eze' }],
    ['u2', { id: 'u2', username: 'nacho' }],
  ])
  const rows = [
    { user_id: 'u1', available_lunch: true, available_dinner: true },
    { user_id: 'u2', available_lunch: false, available_dinner: true },
    { user_id: 'u3', available_lunch: true, available_dinner: false },
  ]

  assert.equal(availabilitySummary(rows, profiles), 'eze (mediodía y noche), nacho (noche)')
  assert.equal(availabilitySummary([], profiles), '')
})

test('isPlanSuggestion pide grupo suficiente y ningún evento', () => {
  assert.equal(isPlanSuggestion({ availableCount: 2, totalPeople: 2, eventsCount: 0 }), true)
  assert.equal(isPlanSuggestion({ availableCount: 2, totalPeople: 3, eventsCount: 0 }), true)
  assert.equal(isPlanSuggestion({ availableCount: 3, totalPeople: 4, eventsCount: 0 }), true)
  assert.equal(isPlanSuggestion({ availableCount: 2, totalPeople: 4, eventsCount: 0 }), false)
  assert.equal(isPlanSuggestion({ availableCount: 1, totalPeople: 2, eventsCount: 0 }), false)
  assert.equal(isPlanSuggestion({ availableCount: 2, totalPeople: 2, eventsCount: 1 }), false)
  assert.equal(isPlanSuggestion({ availableCount: 0, totalPeople: 3, eventsCount: 0 }), false)
  assert.equal(isPlanSuggestion({ availableCount: 3, totalPeople: 0, eventsCount: 0 }), false)
})

test('collectPlanSuggestionDays filtra pasado, eventos y días flojos', () => {
  const availabilitiesByDate = new Map([
    ['2026-12-05', [{}, {}]],
    ['2026-12-12', [{}, {}, {}]],
    ['2026-12-13', [{}]],
    ['2026-12-18', [{}, {}]],
    ['2026-12-20', [{}, {}, {}]],
  ])
  const eventsByDate = new Map([['2026-12-20', [{}]]])

  const days = collectPlanSuggestionDays({
    year: 2026,
    month: 11,
    fromISO: '2026-12-09',
    totalPeople: 4,
    eventsByDate,
    availabilitiesByDate,
  })

  assert.deepEqual(days, [{ iso: '2026-12-12', availableCount: 3 }])
})

test('collectPlanSuggestionDays no sugiere nada con grupo chico', () => {
  const days = collectPlanSuggestionDays({
    year: 2026,
    month: 11,
    fromISO: '2026-12-01',
    totalPeople: 1,
    eventsByDate: new Map(),
    availabilitiesByDate: new Map([['2026-12-12', [{}, {}]]]),
  })

  assert.deepEqual(days, [])
})
