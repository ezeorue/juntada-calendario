import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeAvailabilityNote,
  normalizeInviteCode,
  normalizeUsername,
  validateAvailabilityNote,
  validateColor,
  validateEventForm,
  validateEventPayload,
  validateInviteCode,
  validatePassword,
  validateUsername,
} from '../src/utils/validation.js'

test('normalizeUsername recorta y normaliza unicode', () => {
  assert.equal(normalizeUsername('  Sofi  '), 'Sofi')
  assert.equal(normalizeUsername('Sofi\u0301'), 'Sofí')
})

test('validateUsername aplica formato y longitud', () => {
  assert.equal(validateUsername('sofi_92'), null)
  assert.equal(validateUsername('a.b-c'), null)
  assert.equal(validateUsername('ab'), 'El nombre de usuario necesita al menos 3 caracteres.')
  assert.equal(validateUsername('.sofi'), 'Usá letras, números, punto, guion o guion bajo. Tiene que empezar con letra o número.')
  assert.equal(validateUsername('sofi con espacio'), 'Usá letras, números, punto, guion o guion bajo. Tiene que empezar con letra o número.')
  assert.equal(validateUsername('a'.repeat(25)), 'El nombre de usuario no puede superar los 24 caracteres.')
  assert.equal(validateUsername('emoji😀'), 'Usá letras, números, punto, guion o guion bajo. Tiene que empezar con letra o número.')
})

test('validatePassword exige mínimo de 8 y máximo 72', () => {
  assert.equal(validatePassword('12345678'), null)
  assert.match(validatePassword('1234567'), /al menos 8/)
  assert.match(validatePassword('a'.repeat(73)), /no puede superar/)
  assert.equal(validatePassword(''), 'Ingresá una contraseña.')
})

test('los códigos de invitación se recortan y validan', () => {
  assert.equal(normalizeInviteCode('  ABC-123  '), 'ABC-123')
  assert.equal(validateInviteCode('ABCDEF'), null)
  assert.match(validateInviteCode('corto'), /demasiado corto/)
  assert.equal(validateInviteCode(''), 'Ingresá el código de invitación.')
})

test('validateColor acepta solo hex de 6 dígitos', () => {
  assert.equal(validateColor('#7C5CFF'), null)
  assert.equal(validateColor('#abc'), 'Elegí un color válido.')
  assert.equal(validateColor('violeta'), 'Elegí un color válido.')
})

const validEvent = {
  title: 'Cena en lo de Sofi',
  description: 'Llevo postre',
  event_date: '2026-12-12',
  start_time: '21:00',
  end_time: '23:30',
  location: 'Palermo',
}

test('validateEventForm acepta un evento completo', () => {
  assert.deepEqual(validateEventForm(validEvent), {})
})

test('validateEventForm exige campos y ordena las horas', () => {
  const errors = validateEventForm({
    ...validEvent,
    title: '   ',
    location: '',
    start_time: '22:00',
    end_time: '21:00',
  })
  assert.ok(errors.title)
  assert.ok(errors.location)
  assert.match(errors.end_time, /posterior/)
})

test('validateEventForm aplica límites de longitud', () => {
  const errors = validateEventForm({
    ...validEvent,
    title: 'a'.repeat(121),
    location: 'b'.repeat(161),
    description: 'c'.repeat(2001),
  })
  assert.match(errors.title, /Máximo 120/)
  assert.match(errors.location, /Máximo 160/)
  assert.match(errors.description, /Máximo 2000/)
})

test('validateEventPayload normaliza y convierte vacíos en null', () => {
  const { valid, payload } = validateEventPayload({
    ...validEvent,
    title: '  Cena  ',
    description: '   ',
    end_time: '',
  })
  assert.equal(valid, true)
  assert.equal(payload.title, 'Cena')
  assert.equal(payload.description, null)
  assert.equal(payload.end_time, null)
})

test('validateAvailabilityNote acepta hasta 100 caracteres', () => {
  assert.equal(validateAvailabilityNote(''), null)
  assert.equal(validateAvailabilityNote('   '), null)
  assert.equal(validateAvailabilityNote('a'.repeat(100)), null)
  assert.match(validateAvailabilityNote('a'.repeat(101)), /100/)
})

test('normalizeAvailabilityNote colapsa espacios y recorta', () => {
  assert.equal(normalizeAvailabilityNote('  llego   21:30 '), 'llego 21:30')
  assert.equal(normalizeAvailabilityNote(null), '')
})
