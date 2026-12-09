import { useMemo, useState } from 'react'
import { CalendarPlus, Menu } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useCalendar } from '../contexts/CalendarContext'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useMediaQuery } from '../hooks/useMediaQuery'
import {
  MONTH_NAMES,
  addMonths,
  countByMonth,
  distinctDatesInMonth,
  greeting,
  monthRange,
  parseISODate,
  toISODate,
  todayISO,
} from '../utils/date'
import { Logo } from '../components/ui/Logo'
import { Button } from '../components/ui/Button'
import { collectPlanSuggestionDays } from '../utils/availability'
import { Alert } from '../components/ui/Alert'
import { Modal } from '../components/ui/Modal'
import { Sidebar } from '../components/layout/Sidebar'
import { RealtimeBadge } from '../components/layout/RealtimeBadge'
import { StatsRow } from '../components/calendar/StatsRow'
import { CalendarToolbar, AvailabilityHint } from '../components/calendar/CalendarToolbar'
import { MonthCalendar } from '../components/calendar/MonthCalendar'
import { PlanSuggestionNotice } from '../components/calendar/PlanSuggestionNotice'
import { DayDetailPanel } from '../components/day/DayDetailPanel'
import { EventModal } from '../components/events/EventModal'

export function DashboardPage() {
  const { logout } = useAuth()
  const {
    profiles,
    events,
    availabilities,
    loading,
    error,
    reload,
    realtimeStatus,
    me,
    eventsByDate,
    availabilitiesByDate,
    profileById,
    myAvailabilitySet,
    toggleAvailability,
  } = useCalendar()

  const isDesktop = useMediaQuery('(min-width: 1280px)')
  const today = todayISO()
  const [view, setView] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDate, setSelectedDate] = useState(today)
  const [availabilityMode, setAvailabilityMode] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false)
  const [eventModal, setEventModal] = useState(null)

  useBodyScrollLock(drawerOpen)
  useEscapeKey(() => setDrawerOpen(false), drawerOpen)

  const monthName = MONTH_NAMES[view.month]
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()

  const eventsInMonth = useMemo(
    () => countByMonth(events, 'event_date', view.year, view.month),
    [events, view],
  )
  const availableDays = useMemo(
    () => distinctDatesInMonth(availabilities, view.year, view.month),
    [availabilities, view],
  )
  const myMonthAvailability = useMemo(() => {
    const { start, end } = monthRange(view.year, view.month)
    return [...myAvailabilitySet].filter((iso) => iso >= start && iso <= end).length
  }, [myAvailabilitySet, view])

  const planSuggestions = useMemo(
    () =>
      collectPlanSuggestionDays({
        year: view.year,
        month: view.month,
        fromISO: today,
        totalPeople: profiles.length,
        eventsByDate,
        availabilitiesByDate,
      }),
    [view, today, profiles.length, eventsByDate, availabilitiesByDate],
  )

  const syncViewForDate = (iso) => {
    const date = parseISODate(iso)
    if (date.getFullYear() !== view.year || date.getMonth() !== view.month) {
      setView({ year: date.getFullYear(), month: date.getMonth() })
    }
  }

  const goToMonth = (delta) => {
    const next = addMonths(view.year, view.month, delta)
    setView(next)
    setSelectedDate(toISODate(new Date(next.year, next.month, 1)))
  }

  const goToToday = () => {
    const now = new Date()
    setView({ year: now.getFullYear(), month: now.getMonth() })
    setSelectedDate(todayISO())
  }

  const handleSelectDate = (iso) => {
    setSelectedDate(iso)
    syncViewForDate(iso)
    if (!isDesktop) setMobilePanelOpen(true)
  }

  const handleOpenEvent = (event) => {
    handleSelectDate(event.event_date)
  }

  const handleToggleAvailability = async (iso) => {
    try {
      await toggleAvailability(iso)
    } catch {
      // El provider mostró el error.
    }
  }

  const openCreate = (iso = selectedDate) => {
    setSelectedDate(iso)
    syncViewForDate(iso)
    setEventModal({ date: iso })
  }

  const openEdit = (event) => {
    setEventModal({ event, date: event.event_date })
  }

  const handleSaved = (iso) => {
    setSelectedDate(iso)
    syncViewForDate(iso)
  }

  return (
    <div className="relative z-10 flex min-h-[100dvh]">
      <aside className="hidden w-[304px] shrink-0 lg:block">
        <div className="sticky top-0 h-[100dvh] p-4">
          <div className="flex h-full flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white/50 shadow-soft backdrop-blur-md">
            <Sidebar year={view.year} month={view.month} />
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1220px] px-4 pb-10 pt-5 sm:px-6 lg:py-7 lg:pl-7 lg:pr-6">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="glass-pill grid size-10 place-items-center text-ink shadow-chip"
              aria-label="Abrir menú del grupo"
            >
              <Menu className="size-[18px]" />
            </button>
            <Logo />
            <span className="size-9" aria-hidden="true" />
          </div>

          <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <p className="hidden text-[10px] font-bold uppercase tracking-[0.2em] text-grape sm:block">
                Tu calendario compartido
              </p>
              <h1 className="mt-1 break-words text-[28px] font-extrabold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[34px] lg:text-[38px]">
                {greeting()},{' '}
                <span className="font-display text-[1.16em] font-normal italic tracking-normal text-grape">
                  {me?.username ?? 'che'}
                </span>
              </h1>
              <p className="mt-1.5 text-[12px] text-ink-soft sm:text-sm">
                <span className="font-semibold text-ink">{profiles.length} personas</span> ·{' '}
                {eventsInMonth} {eventsInMonth === 1 ? 'plan' : 'planes'} en{' '}
                <span className="capitalize">{monthName}</span>
                <span className="hidden sm:inline"> · hoy es {parseISODate(today).getDate()}</span>
              </p>
            </div>

            <Button variant="accent" onClick={() => openCreate(selectedDate)} className="shrink-0">
              <CalendarPlus className="size-4" />
              <span className="hidden sm:inline">Nuevo evento</span>
              <span className="sm:hidden">Evento</span>
            </Button>
          </header>

          <StatsRow
            eventsCount={eventsInMonth}
            availableDays={availableDays}
            myFreeDays={myMonthAvailability}
            monthName={monthName}
            daysInMonth={daysInMonth}
          />

          <PlanSuggestionNotice
            days={planSuggestions}
            totalPeople={profiles.length}
            onSelectDay={handleSelectDate}
          />

          {error ? (
            <div className="mt-4">
              <Alert tone="error">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{error.message}</span>
                  <button
                    type="button"
                    onClick={reload}
                    className="rounded-lg bg-white/70 px-2.5 py-1 text-[10px] font-bold text-[#a33249] transition hover:bg-white"
                  >
                    Reintentar
                  </button>
                </div>
              </Alert>
            </div>
          ) : null}

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_356px]">
            <section className="surface-card animate-rise overflow-hidden">
              <CalendarToolbar
                year={view.year}
                month={view.month}
                onPrev={() => goToMonth(-1)}
                onNext={() => goToMonth(1)}
                onToday={goToToday}
                availabilityMode={availabilityMode}
                onToggleAvailability={() => setAvailabilityMode((value) => !value)}
                availabilityCount={myMonthAvailability}
              />

              {availabilityMode ? (
                <AvailabilityHint
                  count={myMonthAvailability}
                  monthName={monthName}
                  onDone={() => setAvailabilityMode(false)}
                />
              ) : null}

              <MonthCalendar
                view={view}
                selectedDate={selectedDate}
                today={today}
                eventsByDate={eventsByDate}
                availabilitiesByDate={availabilitiesByDate}
                profileById={profileById}
                myAvailabilitySet={myAvailabilitySet}
                availabilityMode={availabilityMode}
                loading={loading}
                onSelectDate={handleSelectDate}
                onOpenEvent={handleOpenEvent}
                onQuickCreate={openCreate}
                onToggleAvailability={handleToggleAvailability}
              />
            </section>

            {isDesktop ? (
              <aside className="hidden xl:block">
                <div className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain rounded-3xl">
                  <DayDetailPanel
                    dateISO={selectedDate}
                    onCreateEvent={openCreate}
                    onEditEvent={openEdit}
                    className="surface-card overflow-hidden"
                  />
                </div>
              </aside>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/55 px-3.5 py-2.5 shadow-chip xl:hidden">
            <div className="flex items-center gap-4 text-[10px] font-medium text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-4 rounded-sm border-l-[3px]"
                  style={{ borderLeftColor: '#7C5CFF', backgroundColor: 'rgba(124,92,255,0.12)' }}
                />
                Evento
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="flex -space-x-1">
                  <span className="size-2 rounded-full bg-coral ring-1 ring-white" />
                  <span className="size-2 rounded-full bg-mint ring-1 ring-white" />
                </span>
                Disponible
              </span>
            </div>
            <RealtimeBadge status={realtimeStatus} />
          </div>

          <p className="mt-3 text-center text-[10px] font-medium text-ink-faint xl:hidden">
            Tocá un día para ver eventos y disponibilidades.
          </p>
        </div>
      </main>

      {drawerOpen ? (
        <div className="fixed inset-0 z-[95] lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del grupo">
          <div
            className="absolute inset-0 animate-fade bg-ink/45 backdrop-blur-[3px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 h-[100dvh] w-[320px] max-w-[88vw] animate-slide-in-left overflow-hidden border-r border-white/50 bg-veil shadow-float">
            <Sidebar
              year={view.year}
              month={view.month}
              onClose={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {!isDesktop && mobilePanelOpen ? (
        <Modal
          open
          variant="sheet"
          onClose={() => setMobilePanelOpen(false)}
          hideClose
          bodyClassName="p-0"
          size="md"
        >
          <DayDetailPanel
            dateISO={selectedDate}
            onClose={() => setMobilePanelOpen(false)}
            onCreateEvent={openCreate}
            onEditEvent={openEdit}
          />
        </Modal>
      ) : null}

      {eventModal ? (
        <EventModal
          event={eventModal.event ?? null}
          initialDate={eventModal.date ?? selectedDate}
          onClose={() => setEventModal(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  )
}
