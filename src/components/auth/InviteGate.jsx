import { useEffect, useRef, useState } from 'react'
import { ArrowRight, KeyRound, LoaderCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import { verifyInviteCode, fetchInviteStatus } from '../../services/inviteService'
import { validateInviteCode, normalizeInviteCode } from '../../utils/validation'
import { readableError } from '../../services/errors'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Alert } from '../ui/Alert'

export function InviteGate({ onVerified }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [shake, setShake] = useState(0)
  const [status, setStatus] = useState({ loading: true, configured: null, error: null })
  const inputRef = useRef(null)

  const loadStatus = async () => {
    setStatus({ loading: true, configured: null, error: null })
    try {
      const data = await fetchInviteStatus()
      setStatus({ loading: false, configured: Boolean(data?.configured), error: null })
    } catch (cause) {
      setStatus({ loading: false, configured: null, error: readableError(cause, 'No pudimos consultar el estado del código.') })
    }
  }

  useEffect(() => {
    loadStatus()
    const timer = setTimeout(() => inputRef.current?.focus(), 220)
    return () => clearTimeout(timer)
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    const validation = validateInviteCode(code)
    if (validation) {
      setError(validation)
      setShake((value) => value + 1)
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const result = await verifyInviteCode(normalizeInviteCode(code))
      if (!result.valid) {
        setError('Ese código no es válido. Revisalo y volvé a intentar.')
        setShake((value) => value + 1)
        return
      }
      onVerified(result.token)
    } catch (cause) {
      setError(readableError(cause, 'No pudimos validar el código. Probá de nuevo.'))
      setShake((value) => value + 1)
    } finally {
      setSubmitting(false)
    }
  }

  const notConfigured = status.configured === false

  return (
    <div className="animate-rise">
      <div className="mb-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-grape/15 bg-grape-soft/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-grape-deep">
          <ShieldCheck className="size-3.5" />
          Acceso privado
        </span>
        <h1 className="mt-4 text-[30px] font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[34px]">
          ¿Tenés el código
          <br />
          <span className="font-display text-[1.22em] font-normal italic tracking-normal text-grape">
            de la juntada?
          </span>
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
          Es el código general del grupo. Lo valida el servidor antes de dejarte crear tu cuenta.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div key={shake} className={shake ? 'animate-shake' : undefined}>
          <Field label="Código de invitación" htmlFor="invite-code" icon={KeyRound} error={error}>
            <input
              ref={inputRef}
              id="invite-code"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                if (error) setError(null)
              }}
              placeholder="EJEMPLO-2026"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              className={`field-input h-14 text-center text-lg font-semibold tracking-[0.14em] ${
                error ? 'field-input-error' : ''
              }`}
              aria-invalid={Boolean(error)}
            />
          </Field>
        </div>

        {notConfigured ? (
          <Alert tone="warning">
            El propietario todavía no configuró el código de invitación.
            <button
              type="button"
              onClick={loadStatus}
              className="ml-1 inline-flex items-center gap-1 font-bold underline underline-offset-2"
            >
              <RefreshCw className="size-3" /> Reintentar
            </button>
          </Alert>
        ) : null}

        {status.error ? (
          <Alert tone="info">
            No pudimos consultar el estado del código, pero podés intentar con el tuyo.
          </Alert>
        ) : null}

        <Button
          type="submit"
          size="lg"
          variant="accent"
          loading={submitting}
          disabled={status.loading || notConfigured}
          className="w-full"
        >
          {status.loading ? (
            <>
              Verificando configuración <LoaderCircle className="size-4 animate-spin" />
            </>
          ) : (
            <>
              Desbloquear acceso <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs leading-relaxed text-ink-faint">
        ¿No lo tenés? Pedíselo a quien organiza el calendario.
        <br />
        El código se compara en el backend y no queda guardado en el navegador.
      </p>
    </div>
  )
}
