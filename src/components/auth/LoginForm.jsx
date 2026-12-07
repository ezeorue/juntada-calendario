import { useState } from 'react'
import { ArrowRight, UserRound } from 'lucide-react'
import { signInWithUsername } from '../../services/authService'
import { readableError } from '../../services/errors'
import { normalizeUsername, validateUsername } from '../../utils/validation'
import { Button } from '../ui/Button'
import { Field, TextInput } from '../ui/Field'
import { PasswordInput } from '../ui/PasswordInput'
import { Alert } from '../ui/Alert'

export function LoginForm({ onSwitchMode }) {
  const [form, setForm] = useState({ username: '', password: '' })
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
    if (!form.password) nextErrors.password = 'Ingresá tu contraseña.'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setLoading(true)
    setSubmitError(null)
    try {
      await signInWithUsername(normalizeUsername(form.username), form.password)
    } catch (cause) {
      setSubmitError(readableError(cause, 'No pudimos iniciar sesión.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {submitError ? <Alert tone="error">{submitError}</Alert> : null}

      <Field
        label="Nombre de usuario"
        htmlFor="login-username"
        icon={UserRound}
        error={errors.username}
      >
        <TextInput
          id="login-username"
          value={form.username}
          onChange={update('username')}
          placeholder="tu_nombre"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck="false"
          invalid={Boolean(errors.username)}
          data-autofocus
        />
      </Field>

      <Field label="Contraseña" htmlFor="login-password" error={errors.password}>
        <PasswordInput
          id="login-password"
          value={form.password}
          onChange={update('password')}
          autoComplete="current-password"
          invalid={Boolean(errors.password)}
        />
      </Field>

      <Button type="submit" size="lg" variant="primary" loading={loading} className="mt-1 w-full">
        Entrar a la juntada <ArrowRight className="size-4" />
      </Button>

      <p className="pt-1 text-center text-sm text-ink-soft">
        ¿Primera vez por acá?{' '}
        <button
          type="button"
          onClick={() => onSwitchMode('register')}
          className="font-bold text-grape underline decoration-grape/30 underline-offset-4 transition hover:decoration-grape"
        >
          Creá tu cuenta
        </button>
      </p>
    </form>
  )
}
