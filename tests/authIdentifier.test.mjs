import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_AUTH_EMAIL_DOMAIN,
  normalizeAuthDomain,
  usernameToAuthEmail,
} from '../src/utils/authIdentifier.js'

test('el identificador es determinista y no expone el username', async () => {
  const first = await usernameToAuthEmail('sofi')
  const second = await usernameToAuthEmail('sofi')
  assert.equal(first, second)
  assert.match(first, /^u\.[a-f0-9]{40}@juntada\.invalid$/)
  assert.ok(!first.includes('sofi'))
})

test('mayúsculas y espacios no cambian el identificador', async () => {
  const lower = await usernameToAuthEmail('sofi_92')
  const upper = await usernameToAuthEmail('  SOFI_92  ')
  assert.equal(lower, upper)
})

test('usuarios distintos producen emails distintos', async () => {
  const a = await usernameToAuthEmail('sofi')
  const b = await usernameToAuthEmail('nacho')
  assert.notEqual(a, b)
})

test('normalizeAuthDomain cae al dominio seguro ante valores inválidos', () => {
  assert.equal(normalizeAuthDomain('Juntada.Invalid'), 'juntada.invalid')
  assert.equal(normalizeAuthDomain('@mail.example.com'), 'mail.example.com')
  assert.equal(normalizeAuthDomain('sin-punto'), DEFAULT_AUTH_EMAIL_DOMAIN)
  assert.equal(normalizeAuthDomain(''), DEFAULT_AUTH_EMAIL_DOMAIN)
  assert.equal(normalizeAuthDomain(null), DEFAULT_AUTH_EMAIL_DOMAIN)
})

test('un username vacío lanza error', async () => {
  await assert.rejects(() => usernameToAuthEmail('   '), /username_required/)
})
