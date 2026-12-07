import test from 'node:test'
import assert from 'node:assert/strict'
import {
  availabilitySlotLabel,
  availabilitySummary,
  hasDinner,
  hasLunch,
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
