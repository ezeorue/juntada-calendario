/**
 * Regex de email deliberadamente laxa: solo necesitamos que Supabase Auth
 * acepte el identificador. El usuario nunca ve ni usa este email.
 */
const EMAIL_PATTERN = /^[a-z0-9][a-z0-9._-]*@[a-z0-9.-]+\.[a-z]{2,}$/i

export const DEFAULT_AUTH_EMAIL_DOMAIN = 'juntada.invalid'

export function normalizeAuthDomain(domain) {
  const clean = String(domain ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
  if (!clean || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(clean)) return DEFAULT_AUTH_EMAIL_DOMAIN
  return clean
}

/**
 * Identificador interno estable a partir del username.
 * El hash evita exponer el username en el email técnico de Auth.
 */
export async function usernameToAuthEmail(username, domain = DEFAULT_AUTH_EMAIL_DOMAIN) {
  const safeDomain = normalizeAuthDomain(domain)
  const normalized = String(username ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()

  if (!normalized) throw new Error('username_required')

  const bytes = new TextEncoder().encode(`juntada:auth:v1:${normalized}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

  const email = `u.${hash.slice(0, 40)}@${safeDomain}`
  if (!EMAIL_PATTERN.test(email)) throw new Error('invalid_auth_email')
  return email
}
