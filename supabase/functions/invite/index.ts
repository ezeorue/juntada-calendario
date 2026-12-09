// ============================================================================
// Juntada · Edge Function `invite`
//
// Acciones:
//   { action: "status" }  -> { configured: boolean }
//   { action: "verify", code } -> { valid: true, token } | 401 { valid: false }
//   { action: "register", token | code, username, password, color }
//       Crea la cuenta con service_role SOLO si el código/token es válido.
//       Requiere tener desactivado el registro público en Supabase Auth.
//   { action: "setup", code }  -> define el código UNA sola vez
//       Requiere header: x-setup-secret: <INVITE_SETUP_SECRET>
//
// El código nunca se guarda en texto plano: se guarda salt:sha256 en
// public.app_settings, tabla sin políticas RLS y accesible solo con service_role.
//
// Secrets necesarios:
//   INVITE_SETUP_SECRET   (obligatorio para setup, mínimo 16 caracteres)
//   ALLOWED_ORIGIN        (opcional; "*" o lista separada por comas)
//   RATE_LIMIT_SALT       (opcional; sal para hashear IPs)
//   INVITE_TOKEN_SECRET   (opcional; firma de los tokens de invitación)
//   AUTH_EMAIL_DOMAIN     (opcional; debe coincidir con VITE_AUTH_EMAIL_DOMAIN)
//
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los inyecta Supabase automáticamente.
// Deploy: supabase functions deploy invite --no-verify-jwt
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'

const SETUP_SECRET_MIN_LENGTH = 16
const MAX_FAILED_ATTEMPTS = 8
const ATTEMPT_WINDOW_MINUTES = 15
const CODE_MIN_LENGTH = 8
const CODE_MAX_LENGTH = 64
const SETTINGS_KEY = 'invite_code'
const TOKEN_TTL_SECONDS = 30 * 60
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_LENGTH = 72
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$/
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/
const DEFAULT_COLOR = '#7c5cff'
const DEFAULT_AUTH_EMAIL_DOMAIN = 'juntada.invalid'
const EMAIL_PATTERN = /^[a-z0-9][a-z0-9._-]*@[a-z0-9.-]+\.[a-z]{2,}$/i

const encoder = new TextEncoder()

// Desarrollo local: Vite usa puertos variables, así que aceptamos cualquier
// localhost/127.0.0.1 además de los orígenes configurados.
const LOCAL_ORIGIN_PATTERN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/

function isAllowedOrigin(origin: string, allowed: string[]): boolean {
  if (!origin) return false
  if (allowed.includes(origin)) return true
  if (allowed.includes('*')) return true

  const matchesPattern = allowed.some(
    (entry) => entry.endsWith('/*') && origin.startsWith(entry.slice(0, -1)),
  )
  if (matchesPattern) return true

  return allowed.some((entry) => entry === 'localhost') && LOCAL_ORIGIN_PATTERN.test(origin)
}

function resolveOrigin(request: Request): string {
  const configured = (Deno.env.get('ALLOWED_ORIGIN') ?? '*').trim()
  if (!configured || configured === '*') return '*'

  const allowed = configured
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  const origin = request.headers.get('origin') ?? ''

  if (LOCAL_ORIGIN_PATTERN.test(origin)) return origin
  if (isAllowedOrigin(origin, allowed)) return origin
  return allowed[0] ?? '*'
}

function corsHeaders(origin: string): Record<string, string> {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers':
      'authorization, x-client-info, apikey, content-type, x-setup-secret',
    'access-control-max-age': '86400',
    vary: 'Origin',
  }
}

function json(body: unknown, status = 200, origin = '*'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...corsHeaders(origin),
    },
  })
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false
  let diff = 0
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index)
  }
  return diff === 0
}

function normalizeCode(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const code = value.normalize('NFKC').trim()
  if (code.length < CODE_MIN_LENGTH || code.length > CODE_MAX_LENGTH) return null
  if (/\s/.test(code)) return null
  return code
}

function normalizeUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const username = value.normalize('NFKC').trim()
  if (!USERNAME_PATTERN.test(username)) return null
  return username
}

function normalizeAuthDomain(value: string | undefined): string {
  const clean = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
  if (!clean || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(clean)) {
    return DEFAULT_AUTH_EMAIL_DOMAIN
  }
  return clean
}

/**
 * Mismo derivado que src/utils/authIdentifier.js. Si cambia uno, cambian los dos.
 */
async function usernameToAuthEmail(username: string): Promise<string> {
  const normalized = username.normalize('NFKC').trim().toLowerCase()
  const hash = await sha256Hex(`juntada:auth:v1:${normalized}`)
  const domain = normalizeAuthDomain(Deno.env.get('AUTH_EMAIL_DOMAIN'))
  const email = `u.${hash.slice(0, 40)}@${domain}`
  if (!EMAIL_PATTERN.test(email)) throw new Error('invalid_auth_email')
  return email
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlDecode(value: string): Uint8Array | null {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
    const padding = '='.repeat((4 - (normalized.length % 4)) % 4)
    const binary = atob(normalized + padding)
    return Uint8Array.from(binary, (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

function tokenSecret(): string {
  return (
    Deno.env.get('INVITE_TOKEN_SECRET') ??
    Deno.env.get('INVITE_SETUP_SECRET') ??
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
    ''
  )
}

async function signPayload(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(tokenSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  return base64UrlEncode(new Uint8Array(signature))
}

/**
 * Token corto que prueba que alguien verificó el código en este servidor.
 * No contiene el código y no sirve para leer ni modificar datos.
 */
async function issueInviteToken(): Promise<string> {
  const payload = base64UrlEncode(
    encoder.encode(
      JSON.stringify({
        v: 1,
        exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
      }),
    ),
  )
  return `${payload}.${await signPayload(payload)}`
}

async function isValidInviteToken(token: unknown): Promise<boolean> {
  if (typeof token !== 'string') return false
  const parts = token.split('.')
  if (parts.length !== 2) return false
  const [payload, signature] = parts
  if (!payload || !signature) return false

  const expected = await signPayload(payload)
  if (!timingSafeEqual(signature, expected)) return false

  const raw = base64UrlDecode(payload)
  if (!raw) return false
  try {
    const data = JSON.parse(new TextDecoder().decode(raw))
    return data?.v === 1 && Number(data.exp) > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}

async function codeMatchesStoredHash(code: string, stored: string): Promise<boolean> {
  const [salt, expectedHash] = stored.split(':')
  if (!salt || !expectedHash) return false
  const receivedHash = await sha256Hex(`${salt}:${code}`)
  return timingSafeEqual(receivedHash, expectedHash)
}

function clientAddress(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') ?? ''
  const first = forwarded.split(',')[0]?.trim()
  return (
    first ||
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

function createAdminClient() {
  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceKey) {
    throw new Error('missing_supabase_credentials')
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function recordAttempt(
  admin: ReturnType<typeof createAdminClient>,
  ipHash: string,
  succeeded: boolean,
): Promise<void> {
  const { error } = await admin
    .from('invite_attempts')
    .insert({ ip_hash: ipHash, succeeded })
  if (error) console.error('[invite] no se pudo registrar el intento:', error.message)
}

async function failedAttempts(
  admin: ReturnType<typeof createAdminClient>,
  ipHash: string,
): Promise<number> {
  const since = new Date(Date.now() - ATTEMPT_WINDOW_MINUTES * 60 * 1000).toISOString()
  const { count, error } = await admin
    .from('invite_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .eq('succeeded', false)
    .gte('created_at', since)

  if (error) {
    console.error('[invite] no se pudo leer el rate limit:', error.message)
    return 0
  }
  return count ?? 0
}

Deno.serve(async (request) => {
  const origin = resolveOrigin(request)

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) })
  }

  if (request.method !== 'POST') {
    return json({ error: 'Método no permitido.' }, 405, origin)
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'El cuerpo de la solicitud no es JSON válido.' }, 400, origin)
  }

  const action = body?.action

  let admin
  try {
    admin = createAdminClient()
  } catch {
    console.error('[invite] faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY')
    return json({ error: 'El servicio de invitaciones no está configurado.' }, 503, origin)
  }

  // --------------------------------------------------------------------------
  // Estado: ¿el propietario ya definió un código?
  // --------------------------------------------------------------------------
  if (action === 'status') {
    const { data, error } = await admin
      .from('app_settings')
      .select('key')
      .eq('key', SETTINGS_KEY)
      .maybeSingle()

    if (error) {
      console.error('[invite] error de status:', error.message)
      return json({ error: 'No pudimos consultar la configuración.' }, 500, origin)
    }

    return json({ configured: Boolean(data) }, 200, origin)
  }

  // --------------------------------------------------------------------------
  // Verificación del código (con rate limit por IP)
  // --------------------------------------------------------------------------
  if (action === 'verify') {
    const code = normalizeCode(body.code)
    if (!code) {
      return json(
        { valid: false, error: `El código debe tener entre ${CODE_MIN_LENGTH} y ${CODE_MAX_LENGTH} caracteres, sin espacios.` },
        400,
        origin,
      )
    }

    const rateSalt = Deno.env.get('RATE_LIMIT_SALT') ?? 'juntada-invite-rate-limit'
    const ipHash = await sha256Hex(`${rateSalt}:${clientAddress(request)}`)

    const failures = await failedAttempts(admin, ipHash)
    if (failures >= MAX_FAILED_ATTEMPTS) {
      return json(
        {
          valid: false,
          error: 'Demasiados intentos fallidos. Esperá unos minutos y volvé a probar.',
          retryAfterMinutes: ATTEMPT_WINDOW_MINUTES,
        },
        429,
        origin,
      )
    }

    const { data: setting, error: settingError } = await admin
      .from('app_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle()

    if (settingError) {
      console.error('[invite] error leyendo el código:', settingError.message)
      return json({ valid: false, error: 'No pudimos validar el código.' }, 500, origin)
    }

    if (!setting?.value) {
      return json(
        { valid: false, error: 'El código de invitación todavía no fue configurado.' },
        409,
        origin,
      )
    }

    const stored = String(setting.value)
    if (!stored.includes(':')) {
      console.error('[invite] el valor guardado del código tiene un formato inválido')
      return json({ valid: false, error: 'La configuración del código está dañada.' }, 500, origin)
    }

    const valid = await codeMatchesStoredHash(code, stored)

    await recordAttempt(admin, ipHash, valid)

    if (!valid) {
      return json({ valid: false, error: 'Código inválido.' }, 401, origin)
    }

    // Un código correcto limpia los fallos previos de esa IP.
    const { error: cleanupError } = await admin
      .from('invite_attempts')
      .delete()
      .eq('ip_hash', ipHash)
      .eq('succeeded', false)
    if (cleanupError) console.error('[invite] no se pudo limpiar intentos:', cleanupError.message)

    return json({ valid: true, token: await issueInviteToken() }, 200, origin)
  }

  // --------------------------------------------------------------------------
  // Registro: crea la cuenta con service_role solo con invitación válida
  // --------------------------------------------------------------------------
  if (action === 'register') {
    const rateSalt = Deno.env.get('RATE_LIMIT_SALT') ?? 'juntada-invite-rate-limit'
    const ipHash = await sha256Hex(`${rateSalt}:${clientAddress(request)}`)

    const failures = await failedAttempts(admin, ipHash)
    if (failures >= MAX_FAILED_ATTEMPTS) {
      return json(
        {
          error: 'Demasiados intentos fallidos. Esperá unos minutos y volvé a probar.',
          code: 'rate_limited',
          retryAfterMinutes: ATTEMPT_WINDOW_MINUTES,
        },
        429,
        origin,
      )
    }

    let authorized = await isValidInviteToken(body.token)
    if (!authorized) {
      const code = normalizeCode(body.code)
      if (code) {
        const { data: setting, error: settingError } = await admin
          .from('app_settings')
          .select('value')
          .eq('key', SETTINGS_KEY)
          .maybeSingle()

        if (settingError) {
          console.error('[invite] error leyendo el código:', settingError.message)
          return json({ error: 'No pudimos validar el código.' }, 500, origin)
        }
        authorized = Boolean(setting?.value) && (await codeMatchesStoredHash(code, String(setting.value)))
      }
    }

    if (!authorized) {
      await recordAttempt(admin, ipHash, false)
      return json(
        {
          error: 'El código de invitación no es válido o venció. Volvé a verificarlo.',
          code: 'invite_required',
        },
        401,
        origin,
      )
    }

    const username = normalizeUsername(body.username)
    if (!username) {
      return json(
        {
          error: 'Usá entre 3 y 24 caracteres: letras, números, punto, guion o guion bajo.',
          code: 'invalid_username',
        },
        400,
        origin,
      )
    }

    const password = typeof body.password === 'string' ? body.password : ''
    if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
      return json(
        {
          error: `La contraseña debe tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} caracteres.`,
          code: 'weak_password',
        },
        400,
        origin,
      )
    }

    const color =
      typeof body.color === 'string' && COLOR_PATTERN.test(body.color)
        ? body.color.toLowerCase()
        : DEFAULT_COLOR

    let email: string
    try {
      email = await usernameToAuthEmail(username)
    } catch {
      console.error('[invite] no se pudo derivar el email técnico')
      return json({ error: 'No pudimos preparar la cuenta.' }, 500, origin)
    }

    // email_confirm evita cualquier envío de correo y deja la cuenta lista.
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, color },
    })

    if (createError) {
      const message = String(createError.message ?? '')
      const status = Number(createError.status ?? 0)

      if (
        status === 422 ||
        /already|exists|registered|duplicate/i.test(message) ||
        /username_taken/i.test(message)
      ) {
        return json(
          { error: 'Ese nombre de usuario ya está en uso.', code: 'username_taken' },
          409,
          origin,
        )
      }
      if (/invalid_username/i.test(message)) {
        return json(
          { error: 'El nombre de usuario no es válido.', code: 'invalid_username' },
          400,
          origin,
        )
      }
      if (/password/i.test(message)) {
        return json(
          { error: 'La contraseña no cumple la política de seguridad.', code: 'weak_password' },
          400,
          origin,
        )
      }

      console.error('[invite] error creando usuario:', message)
      return json({ error: 'No pudimos crear la cuenta. Probá de nuevo.' }, 500, origin)
    }

    const { error: cleanupError } = await admin
      .from('invite_attempts')
      .delete()
      .eq('ip_hash', ipHash)
      .eq('succeeded', false)
    if (cleanupError) console.error('[invite] no se pudo limpiar intentos:', cleanupError.message)

    return json({ ok: true, user: { id: created.user?.id, username } }, 201, origin)
  }

  // --------------------------------------------------------------------------
  // Definición del código (una única vez, protegida con secreto de instalación)
  // --------------------------------------------------------------------------
  if (action === 'setup') {
    const setupSecret = Deno.env.get('INVITE_SETUP_SECRET') ?? ''
    if (setupSecret.length < SETUP_SECRET_MIN_LENGTH) {
      return json(
        { error: 'La función no tiene configurado INVITE_SETUP_SECRET (mínimo 16 caracteres).' },
        503,
        origin,
      )
    }

    const provided = request.headers.get('x-setup-secret') ?? ''
    if (!timingSafeEqual(provided, setupSecret)) {
      return json({ error: 'Secreto de instalación inválido.' }, 401, origin)
    }

    const { data: existing, error: existingError } = await admin
      .from('app_settings')
      .select('key')
      .eq('key', SETTINGS_KEY)
      .maybeSingle()

    if (existingError) {
      return json({ error: 'No pudimos revisar la configuración actual.' }, 500, origin)
    }
    if (existing) {
      return json(
        { error: 'El código ya fue configurado. Solo puede definirse una vez.' },
        409,
        origin,
      )
    }

    const code = normalizeCode(body.code)
    if (!code) {
      return json(
        {
          error: `El código debe tener entre ${CODE_MIN_LENGTH} y ${CODE_MAX_LENGTH} caracteres, sin espacios.`,
        },
        400,
        origin,
      )
    }

    const saltBytes = new Uint8Array(16)
    crypto.getRandomValues(saltBytes)
    const salt = Array.from(saltBytes)
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
    const hash = await sha256Hex(`${salt}:${code}`)

    const { error: insertError } = await admin
      .from('app_settings')
      .insert({ key: SETTINGS_KEY, value: `${salt}:${hash}` })

    if (insertError) {
      if (insertError.code === '23505') {
        return json(
          { error: 'El código ya fue configurado. Solo puede definirse una vez.' },
          409,
          origin,
        )
      }
      console.error('[invite] error guardando el código:', insertError.message)
      return json({ error: 'No pudimos guardar el código.' }, 500, origin)
    }

    return json({ ok: true }, 201, origin)
  }

  return json({ error: 'Acción desconocida.' }, 400, origin)
})
