import { useState } from 'react'
import { CalendarDays, KeyRound, ShieldCheck, Sparkles } from 'lucide-react'
import { Logo } from '../components/ui/Logo'
import { InviteGate } from '../components/auth/InviteGate'
import { LoginForm } from '../components/auth/LoginForm'
import { RegisterForm } from '../components/auth/RegisterForm'
import { useToast } from '../contexts/ToastContext'
import { INVITE_TOKEN_KEY } from '../utils/constants'
import { cn } from '../utils/cn'

function MiniCalendar() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[340px]">
      <div className="absolute -right-4 -top-7 z-20 rotate-6 rounded-2xl border border-white/60 bg-sun px-3 py-2 text-[11px] font-bold text-ink shadow-xl">
        ✨ 4 libres este finde
      </div>
      <div className="rounded-[26px] border border-white/20 bg-[#fffdfb] p-4 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-faint">Calendario</p>
            <p className="font-display text-2xl leading-none text-ink">diciembre</p>
          </div>
          <div className="flex -space-x-2">
            <span className="grid size-7 place-items-center rounded-full bg-grape text-[9px] font-bold text-white ring-2 ring-white">SO</span>
            <span className="grid size-7 place-items-center rounded-full bg-coral text-[9px] font-bold text-white ring-2 ring-white">NA</span>
            <span className="grid size-7 place-items-center rounded-full bg-mint text-[9px] font-bold text-white ring-2 ring-white">JU</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day) => (
            <span key={day} className="text-[9px] font-bold uppercase text-ink-faint">
              {day}
            </span>
          ))}
          {Array.from({ length: 25 }, (_, index) => {
            const day = index - 1
            const hasDot = [5, 10, 16, 22].includes(day)
            const dotColor = day === 5 ? '#7C5CFF' : day === 10 ? '#FF6F91' : day === 16 ? '#1FAF84' : '#F4B740'
            return (
              <span
                key={index}
                className={cn(
                  'relative grid aspect-square place-items-center rounded-lg text-[9px] font-semibold',
                  day === 12 ? 'bg-grape text-white' : day > 0 ? 'bg-canvas/70 text-ink-soft' : 'text-transparent',
                )}
              >
                {day > 0 ? day : '·'}
                {hasDot ? (
                  <span
                    className="absolute bottom-0.5 size-1 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                ) : null}
              </span>
            )
          })}
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-2 rounded-xl border border-grape/15 bg-grape-soft/60 px-2.5 py-2">
            <span className="size-1.5 rounded-full bg-grape" />
            <span className="text-[10px] font-semibold text-ink">Cena en lo de Sofi</span>
            <span className="ml-auto text-[9px] text-ink-faint">21:00</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-mint/15 bg-mint-soft/60 px-2.5 py-2">
            <span className="size-1.5 rounded-full bg-mint" />
            <span className="text-[10px] font-semibold text-ink">3 personas disponibles</span>
            <span className="ml-auto text-[9px] text-ink-faint">Sáb</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const toast = useToast()
  const [inviteToken, setInviteToken] = useState(() => {
    try {
      return sessionStorage.getItem(INVITE_TOKEN_KEY)
    } catch {
      return null
    }
  })
  const gatePassed = Boolean(inviteToken)
  const [mode, setMode] = useState('login')

  const handleVerified = (token) => {
    try {
      if (token) sessionStorage.setItem(INVITE_TOKEN_KEY, token)
      else sessionStorage.removeItem(INVITE_TOKEN_KEY)
    } catch {
      // Si el navegador bloquea sessionStorage, el acceso sigue funcionando en memoria.
    }
    setInviteToken(token ?? null)
    toast.success('Código verificado. Ya podés entrar.')
  }

  const resetGate = () => {
    try {
      sessionStorage.removeItem(INVITE_TOKEN_KEY)
    } catch {
      // Nada para limpiar.
    }
    setInviteToken(null)
  }

  return (
    <div className="relative z-10 min-h-[100dvh] lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <aside className="relative hidden overflow-hidden bg-[#221d35] lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div className="pointer-events-none absolute -left-32 -top-32 size-[440px] rounded-full bg-grape/35 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-40 right-[-80px] size-[420px] rounded-full bg-coral/25 blur-[100px]" />
        <div className="pointer-events-none absolute right-16 top-24 size-24 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-28 top-36 size-3 rounded-full bg-sun" />

        <Logo
          className="relative z-10"
          wordmarkClassName="text-[#fffdfb]"
          markClassName="ring-1 ring-white/20"
        />

        <div className="relative z-10 my-6 max-w-[520px]">
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">
            <span className="h-px w-8 bg-white/25" />
            Calendario compartido
          </p>
          <h1 className="mt-4 font-display text-[clamp(3.1rem,5.3vw,4.9rem)] leading-[0.92] tracking-[-0.02em] text-[#fffdfb]">
            Los planes
            <br />
            se hacen
            <br />
            <em className="text-coral">juntos.</em>
          </h1>
          <p className="mt-6 max-w-sm text-[13px] leading-relaxed text-white/55">
            Eventos, lugares y disponibilidades de todo el grupo en un solo lugar.
            Se actualiza solo, sin recargar y sin vueltas.
          </p>
          <div className="mt-9">
            <MiniCalendar />
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-medium text-white/40">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" /> Código validado en el servidor
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" /> Tiempo real
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5" /> Sin emails
          </span>
        </div>
      </aside>

      <main className="relative flex min-h-[100dvh] flex-col px-5 py-6 sm:px-10 lg:px-12 xl:px-16">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
          <span className="rounded-full border border-line bg-white/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-soft">
            Privado
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          <div className="w-full max-w-[440px]">
            {gatePassed ? (
              <div className="animate-rise">
                <div className="mb-6 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/20 bg-mint-soft/70 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#0b7357]">
                    <ShieldCheck className="size-3.5" />
                    Código verificado
                  </span>
                  <button
                    type="button"
                    onClick={resetGate}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-faint transition hover:text-ink"
                  >
                    <KeyRound className="size-3" /> Cambiar código
                  </button>
                </div>

                <div className="mb-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-grape">Paso 2 de 2</p>
                  <h2 className="mt-2 text-[30px] font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[34px]">
                    {mode === 'login' ? (
                      <>
                        Qué bueno
                        <br />
                        <span className="font-display text-[1.22em] font-normal italic tracking-normal text-grape">
                          verte.
                        </span>
                      </>
                    ) : (
                      <>
                        Creá tu
                        <br />
                        <span className="font-display text-[1.22em] font-normal italic tracking-normal text-coral">
                          lugar.
                        </span>
                      </>
                    )}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                    {mode === 'login'
                      ? 'Entrá con tu nombre de usuario y contraseña.'
                      : 'Elegí tu nombre y color. Sin emails, sin confirmaciones raras.'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Modo de acceso"
                  className="mb-5 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-white/55 p-1"
                >
                  {[
                    ['login', 'Ingresar'],
                    ['register', 'Crear cuenta'],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={mode === value}
                      onClick={() => setMode(value)}
                      className={cn(
                        'rounded-xl py-2.5 text-[13px] font-bold transition-all',
                        mode === value
                          ? 'bg-white text-ink shadow-chip'
                          : 'text-ink-soft hover:text-ink',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {mode === 'login' ? (
                  <LoginForm onSwitchMode={setMode} />
                ) : (
                  <RegisterForm
                    onSwitchMode={setMode}
                    inviteToken={inviteToken}
                    onInviteExpired={resetGate}
                  />
                )}
              </div>
            ) : (
              <InviteGate onVerified={handleVerified} />
            )}
          </div>
        </div>

        <footer className="text-center text-[10px] font-medium tracking-wide text-ink-faint">
          juntada · hecho para grupos que se encuentran
        </footer>
      </main>
    </div>
  )
}
