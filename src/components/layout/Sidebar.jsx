import { useMemo, useState } from 'react'
import { Check, LogOut, Palette, Users, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCalendar } from '../../contexts/CalendarContext'
import { useToast } from '../../contexts/ToastContext'
import { readableError } from '../../services/errors'
import {
  MONTH_NAMES,
  monthRange,
  todayISO,
} from '../../utils/date'
import { PROFILE_COLORS, colorName, contrastText } from '../../utils/colors'
import { cn } from '../../utils/cn'
import { Logo } from '../ui/Logo'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { RealtimeBadge } from './RealtimeBadge'

function MemberRow({ profile, isMe, availableCount, availableToday }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-white/60">
      <Avatar name={profile.username} color={profile.color} size={29} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-[12px] font-semibold leading-tight text-ink">
          {profile.username}
          {isMe ? (
            <span className="rounded-full bg-grape-soft px-1 py-0.5 text-[7px] font-bold uppercase tracking-wide text-grape">
              vos
            </span>
          ) : null}
        </p>
        <p className="mt-0.5 truncate text-[9px] font-medium text-ink-faint">
          {availableCount > 0
            ? `${availableCount} ${availableCount === 1 ? 'día libre' : 'días libres'}`
            : 'Sin disponibilidad'}
          {availableToday ? ' · hoy' : ''}
        </p>
      </div>
      {availableToday ? (
        <span className="size-1.5 shrink-0 rounded-full bg-mint" title="Disponible hoy" />
      ) : null}
    </div>
  )
}

export function Sidebar({ onClose, year, month }) {
  const { logout } = useAuth()
  const { profiles, availabilities, me, changeMyColor, realtimeStatus } = useCalendar()
  const toast = useToast()
  const [colorOpen, setColorOpen] = useState(false)
  const [savingColor, setSavingColor] = useState(null)
  const [loggingOut, setLoggingOut] = useState(false)

  const { start, end } = monthRange(year, month)
  const today = todayISO()

  const availableCounts = useMemo(() => {
    const map = new Map()
    for (const row of availabilities) {
      if (row.available_date < start || row.available_date > end) continue
      map.set(row.user_id, (map.get(row.user_id) ?? 0) + 1)
    }
    return map
  }, [availabilities, start, end])

  const availableToday = useMemo(
    () => new Set(availabilities.filter((row) => row.available_date === today).map((row) => row.user_id)),
    [availabilities, today],
  )

  const sortedProfiles = useMemo(
    () =>
      [...profiles].sort((a, b) => {
        if (a.id === me?.id) return -1
        if (b.id === me?.id) return 1
        return a.username.localeCompare(b.username, 'es')
      }),
    [profiles, me],
  )

  const myCount = me ? (availableCounts.get(me.id) ?? 0) : 0

  const handleColor = async (color) => {
    if (savingColor) return
    setSavingColor(color)
    try {
      await changeMyColor(color)
    } catch {
      // changeMyColor ya avisa con un toast y revierte el estado.
    } finally {
      setSavingColor(null)
    }
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      toast.success('Sesión cerrada. Hasta la próxima.')
    } catch (cause) {
      toast.error(readableError(cause, 'No pudimos cerrar sesión.'))
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <Logo />
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg border border-line bg-white/70 text-ink-soft transition hover:text-ink"
            aria-label="Cerrar menú"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <section className="mt-5 rounded-3xl border border-white/90 bg-white/80 p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <Avatar name={me?.username} color={me?.color} size={42} ring />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight text-ink">{me?.username ?? '…'}</p>
            <p className="mt-0.5 text-[10px] font-medium text-ink-faint">
              {myCount} {myCount === 1 ? 'día libre' : 'días libres'} en {MONTH_NAMES[month]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setColorOpen((value) => !value)}
            aria-expanded={colorOpen}
            aria-label="Elegir mi color"
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-lg border transition',
              colorOpen
                ? 'border-grape/30 bg-grape-soft text-grape'
                : 'border-line bg-white text-ink-soft hover:border-grape/20 hover:text-grape',
            )}
          >
            <Palette className="size-4" />
          </button>
        </div>

        {colorOpen ? (
          <div className="mt-3 animate-pop border-t border-line/60 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-faint">
                Tu color
              </p>
              <span className="text-[9px] font-semibold text-ink-soft">
                {colorName(me?.color)}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Paleta de colores">
              {PROFILE_COLORS.map((color) => {
                const active = me?.color?.toLowerCase() === color.value.toLowerCase()
                const saving = savingColor?.toLowerCase() === color.value.toLowerCase()
                return (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => handleColor(color.value)}
                    disabled={Boolean(savingColor)}
                    className={cn(
                      'grid size-7 place-items-center rounded-full transition hover:scale-110 disabled:opacity-60',
                      saving && 'animate-pulse',
                    )}
                    style={{
                      backgroundColor: color.value,
                      boxShadow: active
                        ? `0 0 0 2px #fff, 0 0 0 4px ${color.value}`
                        : undefined,
                    }}
                    aria-label={color.name}
                    aria-pressed={active}
                    title={color.name}
                  >
                    {active ? (
                      <Check
                        className="size-3.5"
                        style={{ color: contrastText(color.value) }}
                        strokeWidth={3}
                      />
                    ) : null}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-ink-faint">
              Se actualiza para todo el grupo al instante.
            </p>
          </div>
        ) : null}
      </section>

      <div className="mt-5 flex min-h-0 flex-1 flex-col">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-ink-faint">
            <Users className="size-3" /> El grupo
          </h2>
          <span className="rounded-full bg-white/70 px-1.5 py-0.5 text-[9px] font-bold text-ink-faint">
            {profiles.length}
          </span>
        </div>
        <div className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1">
          {sortedProfiles.length === 0 ? (
            <p className="px-2 py-3 text-[11px] text-ink-faint">Cargando integrantes…</p>
          ) : (
            sortedProfiles.map((profile) => (
              <MemberRow
                key={profile.id}
                profile={profile}
                isMe={profile.id === me?.id}
                availableCount={availableCounts.get(profile.id) ?? 0}
                availableToday={availableToday.has(profile.id)}
              />
            ))
          )}
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/80 bg-white/55 p-3.5">
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-faint">
          Cómo leerlo
        </p>
        <div className="mt-2 space-y-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-6 shrink-0 rounded-sm border-l-[3px]"
              style={{ borderLeftColor: '#7C5CFF', backgroundColor: 'rgba(124,92,255,0.12)' }}
            />
            <span className="text-[10px] leading-tight text-ink-soft">
              Evento, con el color de quien lo creó
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex w-6 shrink-0 -space-x-1">
              <span className="size-2.5 rounded-full bg-coral ring-1 ring-white" />
              <span className="size-2.5 rounded-full bg-mint ring-1 ring-white" />
            </span>
            <span className="text-[10px] leading-tight text-ink-soft">
              Disponibilidad de cada integrante
            </span>
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t border-line/60 pt-2">
          <RealtimeBadge status={realtimeStatus} />
          <span className="text-[8px] font-medium text-ink-faint">sin recargar</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
        <p className="text-[8px] font-medium leading-tight text-ink-faint">
          Sesión segura
          <br />
          Supabase Auth
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleLogout}
          loading={loggingOut}
          className="h-8 px-2 text-[10px]"
        >
          <LogOut className="size-3.5" /> Salir
        </Button>
      </div>
    </div>
  )
}
