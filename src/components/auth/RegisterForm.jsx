import { useState } from 'react'
import { ArrowRight, Check, Lock, UserRound } from 'lucide-react'
import { signUpWithUsername } from '../../services/authService'
import { isUsernameAvailable } from '../../services/profileService'
import { readableError } from '../../services/errors'
import {
  normalizeUsername,
  validatePassword,
  validateUsername,
} from '../../utils/validation'
import { DEFAULT_COLOR, PROFILE_COLORS, contrastText } from '../../utils/colors'
import { Button } from '../ui/Button'
import { Field, TextInput } from '../ui/Field'
import { PasswordInput } from '../ui/PasswordInput'
import { Alert } from '../ui/Alert'
import { Avatar } from '../ui/Avatar'
import { useToast } from '../../contexts/ToastContext'

export function RegisterForm({ onSwitchMode, inviteToken, onInviteExpired }) {
  const toast = useToast()
  const [form, setForm] = useState({
    username: '',
    password: '',
    confirm: '',
    color: DEFAULT_COLOR,
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [loading, setLoading] = useState(false)

  const update = (field) => (event) => {
    const value = event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSubmitError(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (loading) return

    const nextErrors = {}
    const usernameError = validateUsername(form.username)
    if (usernameError) nextErrors.username = usernameError
    const passwordError = validatePassword(form.password)
    if (passwordError) nextErrors.password = passwordError
    if (form.password !== form.confirm) nextErrors.confirm = 'Las contraseñas no coinciden.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setLoading(true)
    setSubmitError(null)
    try {
      const cleanUsername = normalizeUsername(form.username)
      const available = await isUsernameAvailable(cleanUsername)
      if (!available) {
        setErrors({ username: 'Ese nombre de usuario ya está en uso.' })
        return
      }

      await signUpWithUsername({
        username: cleanUsername,
        password: form.password,
        color: form.color,
        inviteToken,
      })
      toast.success('¡Ya sos parte de la juntada!', {
        description: 'Tu calendario compartido te está esperando.',
      })
    } catch (cause) {
      if (cause?.code === 'username_taken') {
        setErrors({ username: 'Ese nombre de usuario ya está en uso.' })
      } else if (cause?.code === 'invite_required') {
        setSubmitError(readableError(cause, 'Volvé a verificar el código de invitación.'))
        onInviteExpired?.()
      } else {
        setSubmitError(readableError(cause, 'No pudimos crear tu cuenta.'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {submitError ? <Alert tone="error">{submitError}</Alert> : null}

      <Field
        label="Nombre de usuario"
        htmlFor="register-username"
        icon={UserRound}
        error={errors.username}
        hint="Único, visible para el grupo y no se puede cambiar después."
      >
        <TextInput
          id="register-username"
          value={form.username}
          onChange={update('username')}
          placeholder="ej: sofi"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck="false"
          maxLength={24}
          invalid={Boolean(errors.username)}
          data-autofocus
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contraseña" htmlFor="register-password" error={errors.password}>
          <PasswordInput
            id="register-password"
            value={form.password}
            onChange={update('password')}
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
          />
        </Field>
        <Field label="Repetir contraseña" htmlFor="register-confirm" error={errors.confirm}>
          <PasswordInput
            id="register-confirm"
            value={form.confirm}
            onChange={update('confirm')}
            autoComplete="new-password"
            invalid={Boolean(errors.confirm)}
          />
        </Field>
      </div>

      <div>
        <span className="field-label">Tu color en el calendario</span>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white/60 p-3">
          <div className="flex items-center gap-2.5 border-r border-line pr-3">
            <Avatar
              name={form.username || 'vos'}
              color={form.color}
              size={34}
            />
            <div className="leading-tight">
              <p className="text-xs font-bold text-ink">
                {form.username ? normalizeUsername(form.username) : 'vos'}
              </p>
              <p className="text-[10px] text-ink-faint">así te van a ver</p>
            </div>
          </div>
          <div className="flex flex-1 flex-wrap gap-1.5" role="group" aria-label="Elegí tu color">
            {PROFILE_COLORS.map((color) => {
              const active = form.color.toLowerCase() === color.value.toLowerCase()
              return (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, color: color.value }))}
                  className="grid size-7 place-items-center rounded-full transition hover:scale-110"
                  style={{
                    backgroundColor: color.value,
                    boxShadow: active ? `0 0 0 2px #fff, 0 0 0 4px ${color.value}` : undefined,
                  }}
                  aria-label={color.name}
                  aria-pressed={active}
                  title={color.name}
                >
                  {active ? (
                    <Check className="size-3.5" style={{ color: contrastText(color.value) }} strokeWidth={3} />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2 pt-1 text-[11px] leading-relaxed text-ink-faint">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        <p>
          La contraseña la gestiona Supabase Auth. No pedimos email y nunca guardamos tu
          contraseña en texto plano.
        </p>
      </div>

      <Button type="submit" size="lg" variant="accent" loading={loading} className="w-full">
        Crear mi cuenta <ArrowRight className="size-4" />
      </Button>

      <p className="pt-1 text-center text-sm text-ink-soft">
        ¿Ya tenés cuenta?{' '}
        <button
          type="button"
          onClick={() => onSwitchMode('login')}
          className="font-bold text-grape underline decoration-grape/30 underline-offset-4 transition hover:decoration-grape"
        >
          Ingresá
        </button>
      </p>
    </form>
  )
}
