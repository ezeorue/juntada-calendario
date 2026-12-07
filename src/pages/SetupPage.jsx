import { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Copy,
  Database,
  KeyRound,
  RefreshCw,
  ServerCog,
  Terminal,
} from 'lucide-react'
import { Logo } from '../components/ui/Logo'
import { Button } from '../components/ui/Button'

const ENV_TEMPLATE = `VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_PUBLISHABLE_KEY
VITE_AUTH_EMAIL_DOMAIN=juntada.invalid`

function CodeBlock({ children }) {
  return (
    <pre className="mt-2 overflow-x-auto rounded-xl border border-ink/10 bg-[#241f33] px-3.5 py-3 text-[11px] leading-relaxed text-[#e9e2ff]">
      <code>{children}</code>
    </pre>
  )
}

export function SetupPage({ error }) {
  const [copied, setCopied] = useState(false)

  const copyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_TEMPLATE)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="relative z-10 min-h-[100dvh] px-5 py-8 sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <Logo />

        <div className="surface-card mt-8 animate-rise p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sun/30 bg-sun-soft px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8a5a05]">
            Configuración pendiente
          </span>
          <h1 className="mt-4 text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[40px]">
            Falta conectar
            <br />
            <span className="font-display text-[1.15em] font-normal italic tracking-normal text-grape">
              Supabase.
            </span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
            La app está lista, pero necesita las credenciales públicas del proyecto. El propietario
            debe completar estos pasos una sola vez.
          </p>

          {error ? (
            <div className="mt-5 rounded-2xl border border-coral/25 bg-coral-soft/60 p-4 text-[13px] text-[#a33249]">
              <p className="font-bold">No pudimos iniciar la aplicación</p>
              <p className="mt-0.5">{error.message}</p>
              <p className="mt-1 text-xs opacity-80">
                Código: <code>{error.code ?? 'desconocido'}</code>
              </p>
            </div>
          ) : null}

          <div className="mt-7 space-y-3">
            <section className="rounded-2xl border border-line bg-white/60 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <span className="grid size-7 place-items-center rounded-lg bg-grape-soft text-grape">
                  <Database className="size-4" />
                </span>
                1. Crear el proyecto y aplicar las migraciones
              </h2>
              <p className="mt-2 pl-9 text-[13px] leading-relaxed text-ink-soft">
                Abrí <strong>SQL Editor</strong> en Supabase y ejecutá los archivos de{' '}
                <code className="rounded bg-canvas px-1 py-0.5 text-[11px]">supabase/migrations/</code>{' '}
                en orden. También podés usar la CLI:
              </p>
              <div className="pl-9">
                <CodeBlock>{`supabase link --project-ref TU_PROJECT_REF
supabase db push`}</CodeBlock>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-white/60 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <span className="grid size-7 place-items-center rounded-lg bg-coral-soft text-coral">
                  <KeyRound className="size-4" />
                </span>
                2. Definir el código de invitación
              </h2>
              <p className="mt-2 pl-9 text-[13px] leading-relaxed text-ink-soft">
                Desplegá la Edge Function y configurá el secreto de instalación. Después definí el
                código con una sola llamada (solo se puede configurar una vez):
              </p>
              <div className="pl-9">
                <CodeBlock>{`supabase functions deploy invite --no-verify-jwt
supabase secrets set INVITE_SETUP_SECRET=un-secreto-largo

curl -X POST "$SUPABASE_URL/functions/v1/invite" \\
  -H "x-setup-secret: un-secreto-largo" \\
  -H "content-type: application/json" \\
  -d '{"action":"setup","code":"CODIGO-DEL-GRUPO"}'`}</CodeBlock>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-white/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-bold">
                  <span className="grid size-7 place-items-center rounded-lg bg-mint-soft text-mint">
                    <Terminal className="size-4" />
                  </span>
                  3. Crear el archivo <code className="text-[11px]">.env.local</code>
                </h2>
                <button
                  type="button"
                  onClick={copyEnv}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-white px-2 py-1 text-[10px] font-semibold text-ink-soft transition hover:text-ink"
                >
                  {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <div className="pl-9">
                <CodeBlock>{ENV_TEMPLATE}</CodeBlock>
                <p className="mt-2 text-[11px] leading-relaxed text-ink-faint">
                  Usá únicamente la publishable/anon key. La <strong>service_role</strong> nunca va al
                  frontend.
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-white/60 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <span className="grid size-7 place-items-center rounded-lg bg-sun-soft text-[#8a5a05]">
                  <ServerCog className="size-4" />
                </span>
                4. Desactivar la confirmación de email
              </h2>
              <p className="mt-2 pl-9 text-[13px] leading-relaxed text-ink-soft">
                En Supabase: <strong>Authentication → Sign In / Providers → Email</strong>, desactivá
                “Confirm email”. La app usa identificadores internos derivados del usuario, así que no
                hay emails reales que confirmar.
              </p>
            </section>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button variant="accent" onClick={() => window.location.reload()}>
              <RefreshCw className="size-4" /> Reintentar
            </Button>
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-soft underline decoration-line underline-offset-4 transition hover:text-ink"
            >
              Abrir Supabase <ArrowUpRight className="size-3.5" />
            </a>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-ink-faint">
            Todos los pasos están detallados en el README del proyecto.
          </p>
        </div>
      </div>
    </div>
  )
}
