import { LogOut, RefreshCw, TriangleAlert } from 'lucide-react'
import { Logo } from '../components/ui/Logo'
import { Button } from '../components/ui/Button'

export function ConnectionErrorPage({ error, onRetry, onLogout }) {
  return (
    <div className="relative z-10 grid min-h-[100dvh] place-items-center px-5">
      <div className="surface-card w-full max-w-lg animate-rise p-7 sm:p-9">
        <Logo />
        <div className="mt-6 grid size-12 place-items-center rounded-2xl bg-sun-soft text-[#8a5a05]">
          <TriangleAlert className="size-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em]">
          No pudimos abrir tu calendario
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          {error?.message ?? 'Ocurrió un error inesperado al cargar tu perfil.'}
        </p>
        {error?.code === 'profile_missing' ? (
          <p className="mt-2 rounded-xl border border-sun/25 bg-sun-soft/60 p-3 text-xs leading-relaxed text-[#8a5a05]">
            El perfil no existe todavía. Verificá que las migraciones estén aplicadas y que el trigger
            <code className="mx-1 rounded bg-white/60 px-1">handle_new_user</code>
            esté creado en la base de datos.
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button variant="accent" onClick={onRetry}>
            <RefreshCw className="size-4" /> Reintentar
          </Button>
          <Button variant="soft" onClick={onLogout}>
            <LogOut className="size-4" /> Cerrar sesión
          </Button>
        </div>
        {error?.code ? (
          <p className="mt-5 text-[10px] font-medium uppercase tracking-wider text-ink-faint">
            Código de error: {error.code}
          </p>
        ) : null}
      </div>
    </div>
  )
}
